import os
import re
import asyncio
import httpx
from supabase import create_client, Client
from fastapi import FastAPI, HTTPException, Request, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from dotenv import load_dotenv
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

load_dotenv()

# Initialize Rate Limiter
limiter = Limiter(key_func=get_remote_address)

# Setup FastAPI
app = FastAPI()
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Change to specific origin in production
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Configuration ---
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")
APP_SECRET_TOKEN = os.getenv("APP_SECRET_TOKEN")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# --- Security: Input Validation Model ---
class VideoRequest(BaseModel):
    # Enforce a hard cap slightly above your frontend chunk size (2500)
    video_ids: list[str] = Field(..., max_length=3000)

    @field_validator('video_ids')
    @classmethod
    def validate_youtube_ids(cls, v: list[str]) -> list[str]:
        # YouTube IDs are exactly 11 characters (base64url format)
        valid_id_regex = re.compile(r'^[a-zA-Z0-9_-]{11}$')
        for vid in v:
            if not valid_id_regex.match(vid):
                raise ValueError(f"Invalid YouTube ID format detected: {vid}")
        return v

def parse_duration_to_seconds(iso_duration: str) -> int:
    """Converts YouTube's PT1H2M33S format into total integer seconds."""
    if not iso_duration:
        return 0
    match = re.match(r'^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$', iso_duration)
    if not match:
        return 0
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    seconds = int(match.group(3) or 0)
    return hours * 3600 + minutes * 60 + seconds

async def fetch_youtube_batch(client: httpx.AsyncClient, batch: list[str]) -> list[dict]:
    """Fetches a batch of 50 videos from the YouTube API asynchronously."""
    ids_string = ','.join(batch)
    url = f"https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,topicDetails&id={ids_string}&key={YOUTUBE_API_KEY}"
    try:
        response = await client.get(url, timeout=300.0)
        response.raise_for_status()
        yt_response = response.json()
        
        new_vids = []
        for item in yt_response.get('items', []):
            new_vids.append({
                'id': item['id'],
                'duration': parse_duration_to_seconds(item.get('contentDetails', {}).get('duration', '')),
                'publish_date': item.get('snippet', {}).get('publishedAt', '')[:10],
                'category_id': int(item.get('snippet', {}).get('categoryId', 0))
            })
        return new_vids
    except Exception as e:
        print(f"Error fetching YouTube batch: {e}")
        raise e

# Security Dependency
async def verify_app_token(x_app_token: str = Header(...)):
    if x_app_token != APP_SECRET_TOKEN:
        raise HTTPException(status_code=401, detail="Unauthorized client request")

@app.post("/api/metadata", dependencies=[Depends(verify_app_token)])
@limiter.limit("400/minute") # 360/min theoretical max for valid user
async def get_video_metadata(request: Request, payload: VideoRequest):
    unique_ids = payload.video_ids
    if not unique_ids:
        return {"metadata": []}
    
    # 1. Asynchronously check Supabase for cached videos
    cached_videos = []
    
    def fetch_cached(batch):
        return supabase.table('videos').select('*').in_('id', batch).execute().data

    # Query the database concurrently in chunks of 200 to prevent long blocking
    db_tasks = []
    for i in range(0, len(unique_ids), 200):
        batch = unique_ids[i:i+200]
        db_tasks.append(asyncio.to_thread(fetch_cached, batch))
    
    db_results = await asyncio.gather(*db_tasks, return_exceptions=True)
    for res in db_results:
        if isinstance(res, list):
            cached_videos.extend(res)

    cached_ids = {video['id'] for video in cached_videos}
    missing_ids = [vid for vid in unique_ids if vid not in cached_ids]

    # 2. Fetch missing videos from YouTube API concurrently
    new_videos = []
    if missing_ids:
        async with httpx.AsyncClient() as client:
            yt_tasks = []
            for i in range(0, len(missing_ids), 50):
                batch = missing_ids[i:i+50]
                yt_tasks.append(fetch_youtube_batch(client, batch))
            
            # Execute all YouTube batch requests simultaneously
            yt_results = await asyncio.gather(*yt_tasks)
            for res in yt_results:
                new_videos.extend(res)

        found_ids = {vid['id'] for vid in new_videos}
        dead_ids = [vid for vid in missing_ids if vid not in found_ids]
        
        dead_videos = []
        for dead_id in dead_ids:
            dead_videos.append({
                'id': dead_id,
                'duration': None,
                'publish_date': None,
                'category_id': None,
            })
        
        new_videos.extend(dead_videos)

    # 3. Asynchronously Upsert new videos into Supabase
    if new_videos:
        def upsert_videos(batch):
            # Using upsert prevents crashing on duplicate ID inserts 
            supabase.table('videos').upsert(batch).execute()

        upsert_tasks = []
        for i in range(0, len(new_videos), 500):
            batch = new_videos[i:i+500]
            upsert_tasks.append(asyncio.to_thread(upsert_videos, batch))
        
        await asyncio.gather(*upsert_tasks, return_exceptions=True)

    return {"metadata": cached_videos + new_videos}
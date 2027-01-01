# Necessary Libraries & Packages
import os
import re
import asyncio
import logging
from pathlib import Path
import httpx
from supabase import create_client, Client
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from dotenv import load_dotenv
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

logger = logging.getLogger(__name__)

# Load .env File
load_dotenv()

# Initialize Rate Limiter
limiter = Limiter(key_func=get_remote_address)

# Setup FastAPI
app = FastAPI()
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

if os.getenv("APP_ENV") != "production":
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173"],
        allow_methods=["*"],
        allow_headers=["*"],
    )

# Key Configuration
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Input Validation
class VideoRequest(BaseModel):

    # Enforced hard cap slightly above frontend chunk size (2500)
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

# Converts YouTube's PT1H2M33S format into total integer seconds.
def parse_duration_to_seconds(iso_duration: str) -> int:
    if not iso_duration:
        return 0
    match = re.match(r'^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$', iso_duration)
    if not match:
        return 0
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    seconds = int(match.group(3) or 0)
    return hours * 3600 + minutes * 60 + seconds

# Fetches a batch of 50 videos from the YouTube Data API v3 asynchronously
async def fetch_youtube_batch(client: httpx.AsyncClient, batch: list[str]) -> list[dict]:
    ids_string = ','.join(batch)
    try:
        response = await client.get(
            "https://www.googleapis.com/youtube/v3/videos",
            params={
                "part": "snippet,contentDetails,topicDetails",
                "id": ids_string,
                "key": YOUTUBE_API_KEY,
            },
            timeout=300.0,
        )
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
    except httpx.HTTPError as exc:
        if isinstance(exc, httpx.HTTPStatusError):
            logger.warning("YouTube API returned HTTP %s", exc.response.status_code)
            try:
                error_payload = exc.response.json()
            except ValueError:
                error_payload = {}

            error = error_payload.get('error', {}) if isinstance(error_payload, dict) else {}
            reasons = set()
            if isinstance(error, dict):
                api_errors = error.get('errors', [])
                if isinstance(api_errors, list):
                    for item in api_errors:
                        reason = item.get('reason') if isinstance(item, dict) else None
                        if isinstance(reason, str):
                            reasons.add(reason)
                if error.get('status') == 'RESOURCE_EXHAUSTED':
                    reasons.add('quotaExceeded')

            if reasons.intersection({
                'quotaExceeded',
                'dailyLimitExceeded',
                'dailyLimitExceededUnreg',
            }):
                raise HTTPException(
                    status_code=503,
                    detail={'code': 'youtube_daily_quota_exceeded'},
                ) from None
        else:
            logger.warning("YouTube API request failed (%s)", type(exc).__name__)
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve video metadata from YouTube.",
        ) from None

@app.post("/api/metadata")
@limiter.limit("400/minute") # 360/min theoretical max for valid user

# Gather video metadata from Supabase and YouTube Data API v3
async def get_video_metadata(request: Request, payload: VideoRequest):
    unique_ids = payload.video_ids
    if not unique_ids:
        return {"metadata": []}
    
    # Asynchronously check Supabase for cached videos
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

    # Fetch missing videos from YouTube API concurrently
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

        # Caches privated or deleted videos to prevent them from repeatedly calling Data API
        dead_videos = []
        for dead_id in dead_ids:
            dead_videos.append({
                'id': dead_id,
                'duration': None,
                'publish_date': None,
                'category_id': None,
            })
        
        new_videos.extend(dead_videos)

    # Asynchronously upsert new videos into Supabase
    if new_videos:
        def upsert_videos(batch):
            # Using upsert prevents crashing on duplicate ID inserts 
            supabase.table('videos').upsert(batch).execute()

        upsert_tasks = []
        for i in range(0, len(new_videos), 500):
            batch = new_videos[i:i+500]
            upsert_tasks.append(asyncio.to_thread(upsert_videos, batch))
        
        await asyncio.gather(*upsert_tasks, return_exceptions=True)

    # Returns all valid videos cached and processed
    return {"metadata": cached_videos + new_videos}


frontend_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if frontend_dist.is_dir():
    app.mount("/", StaticFiles(directory=str(frontend_dist), html=True), name="frontend")
else:
    logger.info("Frontend build directory %s not found; static file serving is disabled", frontend_dist)

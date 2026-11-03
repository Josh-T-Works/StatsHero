import os
import json
import requests
import re
from supabase import create_client, Client
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

# Setup FastAPI
app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Configuration ---
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")
YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

class VideoRequest(BaseModel):
    video_ids: list[str]

def parse_duration_to_seconds(iso_duration):
    """Converts YouTube's PT1H2M33S format into total integer seconds."""
    match = re.match(r'^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$', iso_duration)
    if not match:
        return 0
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    seconds = int(match.group(3) or 0)
    return hours * 3600 + minutes * 60 + seconds

@app.post("/api/metadata")
def get_video_metadata(request: VideoRequest):
    unique_ids = request.video_ids
    
    # 1. Check Supabase for cached videos
    cached_videos = []
    for i in range(0, len(unique_ids), 1000):
        batch = unique_ids[i:i+1000]
        response = supabase.table('videos').select('*').in_('id', batch).execute()
        cached_videos.extend(response.data)

    cached_ids = {video['id'] for video in cached_videos}
    missing_ids = [vid for vid in unique_ids if vid not in cached_ids]

    # 2. Fetch missing videos from YouTube in batches of 50
    new_videos = []
    for i in range(0, len(missing_ids), 50):
        batch = missing_ids[i:i+50]
        ids_string = ','.join(batch)
        url = f"https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,topicDetails&id={ids_string}&key={YOUTUBE_API_KEY}"
        yt_response = requests.get(url, timeout=(5, 30))
        yt_response.raise_for_status()
        yt_response = yt_response.json()
        
        for item in yt_response.get('items', []):
            new_videos.append({
                'id': item['id'],
                'duration': parse_duration_to_seconds(item['contentDetails']['duration']),
                'publish_date': item['snippet']['publishedAt'][:10],
                'category_id': int(item['snippet']['categoryId']),
                'topic_categories': [topic.split('/wiki/')[-1] for topic in item.get('topicDetails', {}).get('topicCategories', [])]
            })

    # 3. Insert new videos into Supabase
    if new_videos:
        for i in range(0, len(new_videos), 1000):
            supabase.table('videos').insert(new_videos[i:i+1000]).execute()

    return {"metadata": cached_videos + new_videos}
# StatsHero

StatsHero turns expansive YouTube activity into clear, engaging insights. These insights 
come in a variety of charts and illustrations, aiming to give users a simple and diverse 
viewing experience.

## How it works

- The frontend parses `MyActivity.json` in the browser using a Web Worker and WebAssembly. 
The Takeout file itself is not uploaded.
- The frontend sends unique YouTube video IDs to the backend to retrieve public video 
metadata.
- The backend checks a Supabase cache and fetches missing metadata from the YouTube Data API, 
then stores it in Supabase.

## Requirements

- Python 3.12
- Node.js and npm
- A Supabase project with a `public.videos` table. The app expects these columns:

  | Column | Type | Notes |
  | --- | --- | --- |
  | `id` | `text` | Primary key; YouTube video ID |
  | `duration` | `integer` | Duration in seconds; nullable |
  | `publish_date` | `date` | Nullable |
  | `category_id` | `integer` | Nullable |

- A YouTube Data API key with access to the Videos endpoint.

## Configuration

Create `backend/.env` with the credentials for your own services:

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key
YOUTUBE_API_KEY=your-youtube-data-api-key
```

Keep these values private and do not commit the file. The Supabase key is used by the 
backend; do not put it in frontend configuration.

## Run locally

Start the backend in one PowerShell terminal:

```powershell
cd backend
py -3.12 -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn process_takeout:app --app-dir app --reload --port 8000
```

Start the frontend in a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite. In development, the frontend uses `http://localhost:8000` 
for the metadata API by default.

## Build and host

Build the static frontend from `frontend`:

```powershell
npm ci
npm run build
```

The generated site is in `frontend/dist`. Host it alongside the FastAPI backend, or host the 
backend separately and set `VITE_API_URL` to the backend origin when building the frontend. 
If unset in a production build, the frontend calls its own origin for the API.

The backend requires the environment variables above and a reachable Supabase project and 
YouTube Data API. Keep the backend credentials server-side.

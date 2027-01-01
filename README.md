# StatsHero
Try it out yourself! It works on desktop and mobile alike!
https://statshero.cloud.run/

StatsHero turns expansive YouTube activity into clear, engaging insights. These insights come 
in a variety of charts and illustrations, aiming to give you a simple and diverse viewing experience. 

It works by taking in a Google Takeout file as input, parsing its data using C++, fetching external video metadata 
using the YouTube Data API, and storing video metadata to reduce API calls using Python and PostgreSQL. 

The resulting output is clean, impactful data in the form of bar graphs, pie charts, leaderboards, and
a giant word cloud, all tailorable to custom data filters.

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

The repository-root `Dockerfile` builds the Vite frontend and packages it with the FastAPI
backend in one container. FastAPI serves the generated frontend from the same origin as
`/api/metadata`, so no production `VITE_API_URL` is needed.

To build and run the combined app locally from the repository root:

```powershell
docker build -t statshero .
docker run --rm -p 8080:8080 --env-file backend/.env statshero
```

For Cloud Run continuous deployment, select the repository root as the build context and
the root `Dockerfile`. Configure `SUPABASE_URL`, `SUPABASE_KEY`, and `YOUTUBE_API_KEY` on
the Cloud Run service, using Secret Manager for credentials. Do not commit `.env` files;
the root `.dockerignore` excludes them from container builds.

The backend requires a reachable Supabase project and YouTube Data API. Keep the backend
credentials server-side.

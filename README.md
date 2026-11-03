# StatsHero
A YouTube analytics platform that parses YouTube activity data and generates engaging insights.

## Frontend API

The frontend uses `http://localhost:8000` for the metadata API during development. For deployments where the API is hosted separately, set `VITE_API_URL` to the backend origin when building the frontend. If it is not set in production, the frontend uses its own origin.

## Run the backend locally

Start the backend from the `backend` directory so it can load `backend/.env`:

```powershell
.\venv\Scripts\python.exe -m uvicorn process_takeout:app --app-dir app --reload --port 8000
```

Keep this process running while using the frontend. The backend requires `SUPABASE_URL`, `SUPABASE_KEY`, and `YOUTUBE_API_KEY` in `backend/.env`.

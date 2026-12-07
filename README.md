# job-feed-starter

A small Python job feed that cleans `data/jobs.json` (325 fictional posts) into a fresher feed and serves it over HTTP. See `ISSUE.md` for the task and `NOTES.md` for changes.

## Setup

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Tests

```sh
pytest -q
```

## Run the API

```sh
uvicorn app:app --reload
curl "http://127.0.0.1:8000/jobs?city=Pune&q=analyst"
```

Endpoints:
- `GET /`: health check
- `GET /jobs`: optional query params `city`, `q` (title substring), and `fresher_only` (default `true`), sorted newest first

## Run the UI

```sh
cd web
npm install
npm run dev
```

Open `http://localhost:3000` (proxies `/api/jobs` to `http://127.0.0.1:8000/jobs` by default). On Vercel, deploy the repo root for FastAPI and `web/` for Next.js with `NEXT_PUBLIC_API_URL` set to the API URL.

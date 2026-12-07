from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from jobfeed.feed import load, search

JOBS = load()

app = FastAPI(title="Job feed")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"status": "ok", "endpoint": "/jobs"}


@app.get("/jobs")
def list_jobs(city: Optional[str] = None, q: Optional[str] = None, fresher_only: bool = True):
    return search(JOBS, city=city, role_contains=q, fresher_only=fresher_only)

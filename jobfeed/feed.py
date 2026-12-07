"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json
import re
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "jobs.json"

CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai",
}

TRACKING_PARAMS = {"gclid", "fbclid", "ref"}


def load(path=DATA_PATH):
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def normalize_city(city):
    if city is None:
        return ""
    cleaned = " ".join(str(city).split())
    return CITY_ALIASES.get(cleaned.casefold(), cleaned.title())


def min_years(experience):
    """Smallest number of years a post accepts. 'Fresher'/'Internship' = 0."""
    if experience is None:
        return None
    text = str(experience).lower()
    if "fresher" in text or "intern" in text:
        return 0
    numbers = [float(n) for n in re.findall(r"\d+(?:\.\d+)?", text)]
    if not numbers:
        return None
    lowest = min(numbers)
    return int(lowest) if lowest.is_integer() else lowest


def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    years = min_years(job.get("experience"))
    return years is not None and years <= 1


def _is_tracking_param(name):
    lowered = name.lower()
    return lowered.startswith("utm_") or lowered in TRACKING_PARAMS


def _clean_url(url):
    if not url:
        return ""
    parts = urlsplit(str(url).strip())
    kept_params = [
        (key, value)
        for key, value in parse_qsl(parts.query, keep_blank_values=True)
        if not _is_tracking_param(key)
    ]
    query = urlencode(sorted(kept_params))
    return urlunsplit((parts.scheme.lower(), parts.netloc.lower(), parts.path.rstrip("/"), query, ""))


def _normalize_text(value):
    return " ".join(str(value or "").split()).casefold()


def _dedupe_key(job):
    return (
        _normalize_text(job.get("company")),
        _normalize_text(job.get("title")),
        normalize_city(job.get("city")).casefold(),
        _clean_url(job.get("url")),
    )


def dedupe(jobs):
    """Remove the same post listed twice (same company + title + city + url), keeping the first."""
    seen = set()
    unique_jobs = []
    for job in jobs:
        key = _dedupe_key(job)
        if key not in seen:
            seen.add(key)
            unique_jobs.append(job)
    return unique_jobs


def _with_normalized_city(jobs):
    return [dict(job, city=normalize_city(job.get("city"))) for job in jobs]


def fresher_feed(jobs):
    fresher_jobs = [job for job in jobs if is_fresher(job)]
    return _with_normalized_city(dedupe(fresher_jobs))

def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Filter the feed by city and title substring, newest first."""
    results = fresher_feed(jobs) if fresher_only else _with_normalized_city(dedupe(jobs))

    if city and city.strip():
        target_city = normalize_city(city)
        results = [job for job in results if job["city"] == target_city]

    if role_contains and role_contains.strip():
        query = role_contains.strip().casefold()
        results = [job for job in results if query in str(job.get("title") or "").casefold()]

    return sorted(results, key=lambda job: job.get("posted_on") or "", reverse=True)

## Issue 1: experience and city parsing
- what went wrong: so i noticed `min_years` took the last number instead of the lowest, dropping "0-2 yrs" and "1-3 years", and `normalize_city` missed mixed-case aliases.
- how i fixed it: i changed `min_years` to pick the smallest number (including decimals), lowercased city lookups, and made `load()` resolve `data/jobs.json` relative to `feed.py`.
## Issue 2: duplicates and missing freshers
- what went wrong: `dedupe` was case-sensitive, `?utm_source=feed` made reposts look new, and `fresher_feed` deduped before filtering so non-fresher posts hid fresher ones.
- how i fixed it: i updated `dedupe` to normalize fields and strip URL tracking params (`utm_*`, `ref`, `gclid`, `fbclid`), filtered freshers first, and added `search()`, FastAPI `GET /jobs`, and a mobile-first Next.js UI in `web/` (325 raw, 300 unique, 206 fresher).
## Decisions and tradeoffs
- what i dropped: removed the old company/title/city dedupe key since it merged 56 distinct post groups, and kept `is_fresher` strictly on experience (left the 18 "Senior" fresher posts alone per spec).
- kept simple: kept `feed.py` stdlib-only and loaded 325 static rows in memory instead of adding a DB, pagination, or fuzzy matching; would move to indexed storage + pagination once the feed grows or updates live.

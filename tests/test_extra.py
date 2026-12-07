import copy

import pytest

from jobfeed.feed import dedupe, fresher_feed, is_fresher, load, min_years, normalize_city, search

JOBS = load()


def job(**kw):
    base = {"id": "X", "company": "Acme", "title": "Data Analyst", "city": "Pune",
            "experience": "Fresher", "posted_on": "2026-11-01", "url": "https://x/1"}
    return {**base, **kw}


@pytest.mark.parametrize("raw, want", [
    ("bangalore", "Bengaluru"), ("BANGALORE", "Bengaluru"), ("Gurgaon", "Gurugram"),
    ("delhi", "New Delhi"), ("Navi Mumbai", "Mumbai"), ("  navi   MUMBAI ", "Mumbai"),
    ("PUNE", "Pune"), (" new delhi ", "New Delhi"), ("Remote", "Remote"), (None, ""),
])
def test_normalize_city(raw, want):
    assert normalize_city(raw) == want


@pytest.mark.parametrize("raw, want", [
    ("Fresher", 0), ("Freshers welcome", 0), ("Internship", 0), ("0-1 years", 0),
    ("0 to 1 year", 0), ("0-2 yrs", 0), ("0.5-1 years", 0.5), ("1-3 years", 1),
    ("1.5-3 years", 1.5), ("2+ years", 2), ("3-5 years", 3), ("5+ years", 5),
    (None, None), ("Not specified", None),
])
def test_min_years(raw, want):
    assert min_years(raw) == want


def test_is_fresher_edges():
    assert is_fresher({"experience": "0.5-1 years"})
    assert is_fresher({"experience": "1-3 years"})
    assert not is_fresher({"experience": "1.5-3 years"})
    assert not is_fresher({"experience": "2+ years"})
    assert not is_fresher({"experience": None})
    assert not is_fresher({})


def test_dedupe_tracking_params_and_case():
    a = job(url="https://x/1")
    b = job(company="ACME", title="data analyst", city="pune",
            url="HTTPS://X/1/?utm_source=feed&utm_medium=x&gclid=1&fbclid=2&ref=linkedin")
    assert dedupe([a, b]) == [a]


def test_dedupe_keeps_distinct_urls_and_real_query():
    jobs = [job(url="https://x/1"), job(url="https://x/2"), job(url="https://x/1?job_id=42")]
    assert len(dedupe(jobs)) == 3
    reordered = [job(url="https://x/1?a=1&b=2"), job(url="https://x/1?b=2&a=1&utm_source=feed")]
    assert len(dedupe(reordered)) == 1


def test_dedupe_missing_url():
    a, b = job(url=None), job(url="")
    c = {k: v for k, v in job().items() if k != "url"}
    assert dedupe([a, b, c]) == [a]


def test_dedupe_real_data():
    assert len(JOBS) == 325
    assert len(dedupe(JOBS)) == 300


def test_fresher_feed_not_shadowed_by_senior_listing():
    senior = job(id="S", experience="5+ years")
    fresher = job(id="F", city="PUNE", url="https://x/1?utm_source=feed")
    assert [j["id"] for j in fresher_feed([senior, fresher])] == ["F"]


def test_fresher_feed_real_data_and_no_mutation():
    before = copy.deepcopy(JOBS)
    feed = fresher_feed(JOBS)
    assert len(feed) == 206
    assert all(is_fresher(j) for j in feed)
    assert JOBS == before


def test_search_city_alias_and_role():
    out = search(JOBS, city="bangalore", role_contains="DEVELOPER")
    assert out
    assert all(j["city"] == "Bengaluru" and "developer" in j["title"].lower() for j in out)


def test_search_pune_analyst():
    assert [j["id"] for j in search(JOBS, city="Pune", role_contains="analyst")] == ["J156"]


def test_search_empty_filters_match_feed():
    assert len(search(JOBS)) == 206
    assert len(search(JOBS, city="  ", role_contains="")) == 206
    assert len(search(JOBS, city=None, role_contains=None)) == 206


def test_search_fresher_only_false():
    before = copy.deepcopy(JOBS)
    out = search(JOBS, fresher_only=False)
    assert len(out) == 300
    assert any(not is_fresher(j) for j in out)
    assert JOBS == before


def test_search_newest_first_stable():
    jobs = [job(id="a", posted_on="2026-10-01", url="1"), job(id="b", posted_on="2026-11-01", url="2"),
            job(id="c", posted_on="2026-11-01", url="3")]
    assert [j["id"] for j in search(jobs)] == ["b", "c", "a"]
    dates = [j["posted_on"] for j in search(JOBS)]
    assert dates == sorted(dates, reverse=True)

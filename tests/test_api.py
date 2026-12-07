import pytest

pytest.importorskip("fastapi")
try:
    from fastapi.testclient import TestClient
except (ImportError, RuntimeError):
    pytest.skip("TestClient requires httpx2 or httpx", allow_module_level=True)

from app import app


def test_root_endpoint():
    client = TestClient(app)
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "endpoint": "/jobs"}


def test_jobs_endpoint():
    client = TestClient(app)
    response = client.get("/jobs", params={"city": "Pune", "q": "analyst"})
    assert response.status_code == 200
    assert [job["id"] for job in response.json()] == ["J156"]
    assert len(client.get("/jobs").json()) == 206
    assert len(client.get("/jobs", params={"fresher_only": "false"}).json()) == 300
    cors = client.get("/jobs", headers={"Origin": "https://example.com"})
    assert cors.headers["access-control-allow-origin"] == "*"

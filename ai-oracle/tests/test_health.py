from fastapi.testclient import TestClient

from main import app


client = TestClient(app)


def test_root_and_health_endpoints():
    root = client.get("/")
    health = client.get("/health")
    assert root.status_code == 200
    assert root.json()["service"] == "AI Oracle"
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"

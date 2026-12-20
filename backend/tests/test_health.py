from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_returns_200():
    res = client.get("/health")
    assert res.status_code == 200


def test_health_has_expected_fields():
    res = client.get("/health")
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "resumeradar-backend"
    assert "version" in body


def test_health_works_without_ai_key(monkeypatch):
    # /health must not depend on AI configuration at all.
    monkeypatch.setattr("app.config.settings.ai_provider", "none")
    monkeypatch.setattr("app.config.settings.ai_api_key", "")
    res = client.get("/health")
    assert res.status_code == 200

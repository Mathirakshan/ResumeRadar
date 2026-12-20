import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services import auth_service

client = TestClient(app)


@pytest.fixture(autouse=True)
def _clean_auth_store(monkeypatch):
    monkeypatch.setattr("app.config.settings.supabase_url", "")
    monkeypatch.setattr("app.config.settings.supabase_anon_key", "")
    monkeypatch.setattr("app.config.settings.app_env", "testing")
    auth_service.reset_local_store()
    yield
    auth_service.reset_local_store()


def test_auth_config_reports_mode():
    res = client.get("/api/auth/config")
    assert res.status_code == 200
    data = res.json()
    assert data["supabase_configured"] is False
    assert data["auth_mode"] == "local_jwt"


def test_auth_signup_login_and_me_flow():
    signup = client.post(
        "/api/auth/signup",
        json={"name": "Alex", "email": "alex@example.com", "password": "strongPassword123"},
    )
    assert signup.status_code == 201
    s_data = signup.json()
    assert s_data["success"] is True
    assert s_data["user"]["name"] == "Alex"
    assert s_data["user"]["email"] == "alex@example.com"
    assert s_data["token"]

    # Duplicate signup returns 409
    dup = client.post(
        "/api/auth/signup",
        json={"name": "Alex 2", "email": "alex@example.com", "password": "strongPassword123"},
    )
    assert dup.status_code == 409
    assert dup.json()["error"]["code"] == "EMAIL_EXISTS"

    # Wrong password rejected with 401
    bad = client.post(
        "/api/auth/login",
        json={"email": "alex@example.com", "password": "wrongPassword"},
    )
    assert bad.status_code == 401
    assert bad.json()["error"]["code"] == "INVALID_CREDENTIALS"

    # Valid login returns signed JWT
    login = client.post(
        "/api/auth/login",
        json={"email": "alex@example.com", "password": "strongPassword123"},
    )
    assert login.status_code == 200
    token = login.json()["token"]

    # /me with valid token succeeds
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "alex@example.com"

    # /me without token or with tampered token fails
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}tampered"}).status_code == 401


def test_auth_signup_rejects_short_password():
    res = client.post(
        "/api/auth/signup",
        json={"name": "Bob", "email": "bob@example.com", "password": "123"},
    )
    assert res.status_code == 422
    assert res.json()["success"] is False


def test_auth_logout():
    res = client.post("/api/auth/logout")
    assert res.status_code == 200
    assert res.json()["success"] is True

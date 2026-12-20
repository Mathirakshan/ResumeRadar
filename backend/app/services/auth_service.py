"""
Authentication service supporting two real modes:
1. Supabase Auth (when SUPABASE_URL and SUPABASE_ANON_KEY are genuinely configured).
2. Local SQLite + salted scrypt password hashing + signed HS256 JWT tokens.

Never issues mock tokens or skips password verification.
"""
import logging
import os
import sqlite3
import tempfile
import threading
import uuid
from datetime import datetime, timezone

import httpx

from app.config import settings
from app.core.errors import AppError
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)

logger = logging.getLogger("resumeradar.auth")

_db_lock = threading.Lock()
_mem_conn: sqlite3.Connection | None = None


def _get_db_path() -> str:
    if settings.auth_db_path:
        return settings.auth_db_path
    if settings.app_env in ("test", "testing"):
        return ":memory:"
    return os.path.join(tempfile.gettempdir(), "resumeradar_auth.db")


def _connect() -> sqlite3.Connection:
    global _mem_conn
    db_path = _get_db_path()
    if db_path == ":memory:":
        if _mem_conn is None:
            _mem_conn = sqlite3.connect(":memory:", check_same_thread=False)
            _mem_conn.row_factory = sqlite3.Row
            _init_schema(_mem_conn)
        return _mem_conn
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    _init_schema(conn)
    return conn


def _init_schema(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.commit()


def reset_local_store() -> None:
    """Test helper to clear local auth records cleanly."""
    with _db_lock:
        conn = _connect()
        conn.execute("DELETE FROM users")
        conn.commit()
        if _get_db_path() != ":memory:":
            conn.close()


def _public_user(user_id: str, email: str, name: str) -> dict:
    return {"id": user_id, "email": email, "name": name}


async def signup_user(email: str, password: str, name: str | None = None) -> dict:
    display_name = (name or "").strip() or email.split("@")[0].replace(".", " ").title()

    if settings.supabase_configured:
        return await _supabase_signup(email, password, display_name)

    user_id = f"usr_{uuid.uuid4().hex}"
    pw_hash = hash_password(password)
    now_iso = datetime.now(timezone.utc).isoformat()

    with _db_lock:
        conn = _connect()
        try:
            conn.execute(
                "INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)",
                (user_id, email, display_name, pw_hash, now_iso),
            )
            conn.commit()
        except sqlite3.IntegrityError:
            raise AppError("EMAIL_EXISTS", "An account with this email already exists.", 409)
        finally:
            if _get_db_path() != ":memory:":
                conn.close()

    token = create_access_token({"sub": user_id, "email": email, "name": display_name})
    return {
        "success": True,
        "token": token,
        "token_type": "bearer",
        "auth_mode": "local_jwt",
        "user": _public_user(user_id, email, display_name),
        "email_confirmation_required": False,
    }


async def login_user(email: str, password: str) -> dict:
    if settings.supabase_configured:
        return await _supabase_login(email, password)

    with _db_lock:
        conn = _connect()
        try:
            row = conn.execute(
                "SELECT id, email, name, password_hash FROM users WHERE email = ?",
                (email,),
            ).fetchone()
        finally:
            if _get_db_path() != ":memory:":
                conn.close()

    if row is None or not verify_password(password, row["password_hash"]):
        raise AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401)

    token = create_access_token({"sub": row["id"], "email": row["email"], "name": row["name"]})
    return {
        "success": True,
        "token": token,
        "token_type": "bearer",
        "auth_mode": "local_jwt",
        "user": _public_user(row["id"], row["email"], row["name"]),
        "email_confirmation_required": False,
    }


async def get_current_user(authorization: str | None) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise AppError("UNAUTHORIZED", "Missing Bearer authentication token.", 401)
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise AppError("UNAUTHORIZED", "Missing Bearer authentication token.", 401)

    if settings.supabase_configured:
        return await _supabase_get_user(token)

    claims = decode_access_token(token)
    user_id = claims.get("sub")
    if not user_id:
        raise AppError("INVALID_TOKEN", "Token missing subject claim.", 401)

    with _db_lock:
        conn = _connect()
        try:
            row = conn.execute(
                "SELECT id, email, name FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
        finally:
            if _get_db_path() != ":memory:":
                conn.close()

    if row is None:
        raise AppError("UNAUTHORIZED", "Account no longer exists.", 401)

    return _public_user(row["id"], row["email"], row["name"])


async def _supabase_signup(email: str, password: str, name: str) -> dict:
    headers = {"apikey": settings.supabase_anon_key, "Content-Type": "application/json"}
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.post(
                f"{settings.supabase_url}/auth/v1/signup",
                headers=headers,
                json={"email": email, "password": password, "data": {"name": name}},
            )
    except httpx.RequestError:
        raise AppError("AUTH_UNAVAILABLE", "Could not reach Supabase Auth.", 503)

    if res.status_code >= 400:
        data = res.json() if res.content else {}
        msg = data.get("msg") or data.get("error_description") or "Could not create account."
        raise AppError("SIGNUP_FAILED", msg, 400 if res.status_code < 500 else 503)

    data = res.json()
    user_obj = data.get("user") or data
    user_id = user_obj.get("id", "")
    token = data.get("access_token")
    return {
        "success": True,
        "token": token,
        "token_type": "bearer",
        "auth_mode": "supabase",
        "user": _public_user(user_id, user_obj.get("email", email), name),
        "email_confirmation_required": token is None,
    }


async def _supabase_login(email: str, password: str) -> dict:
    headers = {"apikey": settings.supabase_anon_key, "Content-Type": "application/json"}
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            res = await client.post(
                f"{settings.supabase_url}/auth/v1/token?grant_type=password",
                headers=headers,
                json={"email": email, "password": password},
            )
    except httpx.RequestError:
        raise AppError("AUTH_UNAVAILABLE", "Could not reach Supabase Auth.", 503)

    if res.status_code in (400, 401):
        raise AppError("INVALID_CREDENTIALS", "Invalid email or password.", 401)
    if res.status_code >= 400:
        raise AppError("AUTH_UNAVAILABLE", "Authentication service returned an error.", 503)

    data = res.json()
    user_obj = data.get("user") or {}
    meta = user_obj.get("user_metadata") or {}
    display_name = meta.get("name") or email.split("@")[0].title()
    return {
        "success": True,
        "token": data.get("access_token"),
        "token_type": "bearer",
        "auth_mode": "supabase",
        "user": _public_user(user_obj.get("id", ""), user_obj.get("email", email), display_name),
        "email_confirmation_required": False,
    }


async def _supabase_get_user(token: str) -> dict:
    headers = {"apikey": settings.supabase_anon_key, "Authorization": f"Bearer {token}"}
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            res = await client.get(f"{settings.supabase_url}/auth/v1/user", headers=headers)
    except httpx.RequestError:
        raise AppError("AUTH_UNAVAILABLE", "Could not verify session with Supabase.", 503)

    if res.status_code in (401, 403):
        raise AppError("INVALID_TOKEN", "Invalid or expired session token.", 401)
    if res.status_code >= 400:
        raise AppError("AUTH_UNAVAILABLE", "Authentication verification failed.", 503)

    data = res.json()
    meta = data.get("user_metadata") or {}
    email = data.get("email", "")
    name = meta.get("name") or (email.split("@")[0].title() if email else "User")
    return _public_user(data.get("id", ""), email, name)

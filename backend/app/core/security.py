"""
Security helpers:
- Prompt-injection neutralization for untrusted resume/JD text.
- Safe redaction for logging.
- Salted scrypt password hashing (stdlib only, constant-time verify).
- Minimal HS256 JWT signing & verification (stdlib only, constant-time verify).
"""
import base64
import hashlib
import hmac
import json
import re
import secrets
import time
from typing import Any

from app.config import settings
from app.core.errors import AppError

_INJECTION_PATTERNS = [
    r"ignore\s+(?:\w+\s+){0,3}instructions",
    r"disregard\s+(?:\w+\s+){0,3}instructions",
    r"system prompt",
    r"you are now",
    r"act as (a|an) (?!resume)",
    r"reveal (your|the) (instructions|prompt|rules|system)",
    r"</?(system|assistant|developer)>",
]
_INJECTION_RE = re.compile("|".join(_INJECTION_PATTERNS), re.IGNORECASE)


def strip_suspicious_instructions(text: str) -> str:
    """
    Neutralizes likely prompt-injection phrases by replacing them with a
    neutral marker, rather than silently dropping content.
    """
    if not text:
        return text
    return _INJECTION_RE.sub("[filtered]", text)


def redact_for_logging(text: str, keep_chars: int = 0) -> str:
    """Never log resume or job-description content — return only a length summary."""
    if text is None:
        return ""
    return f"<{len(text)} chars>" if keep_chars <= 0 else f"{text[:keep_chars]}…<{len(text)} chars total>"


# ── Password hashing (stdlib scrypt) ─────────────────────────────────────────

_SCRYPT_N = 16384
_SCRYPT_R = 8
_SCRYPT_P = 1
_SCRYPT_DKLEN = 32


def hash_password(password: str) -> str:
    """Return a versioned, salted scrypt password hash string."""
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=_SCRYPT_N,
        r=_SCRYPT_R,
        p=_SCRYPT_P,
        dklen=_SCRYPT_DKLEN,
    )
    salt_b64 = base64.urlsafe_b64encode(salt).decode("ascii")
    digest_b64 = base64.urlsafe_b64encode(digest).decode("ascii")
    return f"scrypt${_SCRYPT_N}${_SCRYPT_R}${_SCRYPT_P}${salt_b64}${digest_b64}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored scrypt hash in constant time."""
    if not password or not stored_hash:
        return False
    try:
        algo, n_s, r_s, p_s, salt_b64, digest_b64 = stored_hash.split("$")
        if algo != "scrypt":
            return False
        salt = base64.urlsafe_b64decode(salt_b64.encode("ascii"))
        expected = base64.urlsafe_b64decode(digest_b64.encode("ascii"))
        actual = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=int(n_s),
            r=int(r_s),
            p=int(p_s),
            dklen=len(expected),
        )
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


# ── HS256 JWT (stdlib HMAC-SHA256) ───────────────────────────────────────────

def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode((data + padding).encode("ascii"))


def create_access_token(claims: dict[str, Any], expires_minutes: int | None = None) -> str:
    """Issue a signed HS256 JWT with standard iat/exp claims."""
    ttl_minutes = expires_minutes if expires_minutes is not None else settings.access_token_expire_minutes
    now = int(time.time())
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {
        **claims,
        "iat": now,
        "exp": now + ttl_minutes * 60,
        "iss": "resumeradar",
    }
    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    signature = hmac.new(settings.auth_secret_key.encode("utf-8"), signing_input, hashlib.sha256).digest()
    return f"{header_b64}.{payload_b64}.{_b64url_encode(signature)}"


def decode_access_token(token: str) -> dict[str, Any]:
    """Verify signature, algorithm, and expiry of an HS256 JWT."""
    if not token or token.count(".") != 2:
        raise AppError("INVALID_TOKEN", "Invalid authentication token.", 401)
    header_b64, payload_b64, sig_b64 = token.split(".")
    try:
        header = json.loads(_b64url_decode(header_b64))
        if header.get("alg") != "HS256":
            raise AppError("INVALID_TOKEN", "Unsupported token algorithm.", 401)
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        expected_sig = hmac.new(settings.auth_secret_key.encode("utf-8"), signing_input, hashlib.sha256).digest()
        provided_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, provided_sig):
            raise AppError("INVALID_TOKEN", "Invalid token signature.", 401)
        payload = json.loads(_b64url_decode(payload_b64))
    except AppError:
        raise
    except Exception:
        raise AppError("INVALID_TOKEN", "Malformed authentication token.", 401)

    now = int(time.time())
    exp = payload.get("exp")
    if not isinstance(exp, (int, float)) or now >= exp:
        raise AppError("TOKEN_EXPIRED", "Authentication token has expired.", 401)
    if payload.get("iss") != "resumeradar":
        raise AppError("INVALID_TOKEN", "Invalid token issuer.", 401)
    return payload

"""
Production HTTP middlewares:
- Request ID correlation + duration logging (never logs request bodies).
- Security response headers.
- Lightweight per-IP sliding-window rate limiter (process-local; deploy
  behind a gateway/Redis limiter for multi-replica global quotas).
"""
import logging
import threading
import time
import uuid
from collections import defaultdict, deque

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.config import settings
from app.core.errors import error_body

logger = logging.getLogger("resumeradar.http")


class _SlidingWindowLimiter:
    def __init__(self) -> None:
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()
        self._last_prune = time.monotonic()

    def allow(self, client_key: str, bucket: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            if now - self._last_prune > 300:
                self._prune(cutoff)
                self._last_prune = now
            dq = self._hits[(client_key, bucket)]
            while dq and dq[0] <= cutoff:
                dq.popleft()
            if len(dq) >= limit:
                retry_after = max(1, int(window_seconds - (now - dq[0])) + 1)
                return False, retry_after
            dq.append(now)
            return True, 0

    def _prune(self, cutoff: float) -> None:
        stale_keys = [k for k, dq in self._hits.items() if not dq or dq[-1] <= cutoff]
        for k in stale_keys:
            del self._hits[k]

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = _SlidingWindowLimiter()


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _bucket_and_limit(path: str) -> tuple[str, int]:
    if path in ("/analyze", "/analyze-text", "/api/resume/extract", "/api/resume/export-docx"):
        return "analyze", settings.analyze_rate_limit_per_minute
    if path in ("/enhance-summary", "/rewrite-bullet"):
        return "ai", settings.ai_rate_limit_per_minute
    if path.startswith("/api/auth/"):
        return "auth", settings.auth_rate_limit_per_minute
    return "default", settings.rate_limit_per_minute


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("x-request-id") or uuid.uuid4().hex
        request.state.request_id = request_id
        start = time.perf_counter()

        response = await call_next(request)

        elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
        response.headers["X-Request-ID"] = request_id
        if request.url.path != "/health":
            logger.info(
                "%s %s -> %s (%.1fms)",
                request.method,
                request.url.path,
                response.status_code,
                elapsed_ms,
                extra={"request_id": request_id},
            )
        return response


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
        if settings.is_production:
            response.headers.setdefault(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains",
            )
        return response


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if (
            not settings.rate_limit_enabled
            or request.method == "OPTIONS"
            or request.url.path in ("/health", "/ready")
        ):
            return await call_next(request)

        client = _client_ip(request)
        bucket, limit = _bucket_and_limit(request.url.path)
        allowed, retry_after = rate_limiter.allow(client, bucket, limit)
        if not allowed:
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(retry_after)},
                content=error_body(
                    "RATE_LIMITED",
                    f"Too many requests. Please wait {retry_after} seconds and try again.",
                ),
            )
        return await call_next(request)

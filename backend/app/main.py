import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import analyze, auth, health, resume, rewrite
from app.config import settings
from app.core.errors import register_error_handlers
from app.core.logging import configure_logging
from app.core.middleware import (
    RateLimitMiddleware,
    RequestContextMiddleware,
    SecurityHeadersMiddleware,
)
from app.services.ai_provider import close_http_client, init_http_client

configure_logging()
logger = logging.getLogger("resumeradar")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_http_client()
    if settings.is_production and settings.auth_secret_is_ephemeral and not settings.supabase_configured:
        logger.warning(
            "AUTH_SECRET_KEY is not set in production; using an ephemeral key. "
            "Tokens will become invalid on restart — set AUTH_SECRET_KEY or configure Supabase."
        )
    logger.info(
        "ResumeRadar API starting (env=%s, ai=%s, auth=%s)",
        settings.app_env,
        "enabled" if settings.ai_configured else "disabled",
        "supabase" if settings.supabase_configured else "local_jwt",
    )
    try:
        yield
    finally:
        await close_http_client()


app = FastAPI(
    title="ResumeRadar API",
    version="2.0.0",
    description="Production API for resume parsing, explainable ATS analysis, DOCX export, auth, and AI-assisted rewriting.",
    docs_url="/docs" if settings.docs_enabled else None,
    redoc_url="/redoc" if settings.docs_enabled else None,
    openapi_url="/openapi.json" if settings.docs_enabled else None,
    lifespan=lifespan,
)

# Middlewares (outermost added last runs first)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestContextMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
    expose_headers=["X-Request-ID", "Content-Disposition", "Retry-After"],
)

register_error_handlers(app)

app.include_router(health.router)
app.include_router(analyze.router)
app.include_router(rewrite.router)
app.include_router(resume.router)
app.include_router(auth.router)

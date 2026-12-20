from fastapi import APIRouter

from app.config import settings
from app.models.responses import HealthResponse

router = APIRouter(tags=["health"])

SERVICE_NAME = "resumeradar-backend"
VERSION = "2.0.0"


@router.get("/health", response_model=HealthResponse)
async def health():
    # Intentionally has no dependency on the AI provider or any external
    # service — this must return 200 even if AI_PROVIDER=none.
    return HealthResponse(
        status="ok",
        service=SERVICE_NAME,
        version=VERSION,
        environment=settings.app_env,
        ai_configured=settings.ai_configured,
        supabase_configured=settings.supabase_configured,
    )


@router.get("/ready", response_model=HealthResponse)
async def readiness():
    return await health()

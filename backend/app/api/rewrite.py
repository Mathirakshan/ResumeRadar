from fastapi import APIRouter, Depends

from app.config import settings
from app.core.errors import AppError
from app.dependencies import get_ai_provider
from app.models.requests import EnhanceSummaryRequest, RewriteBulletRequest
from app.models.responses import EnhanceSummaryResponse, RewriteBulletResponse
from app.services.ai_provider import AIProvider

router = APIRouter(tags=["rewrite"])


@router.post("/enhance-summary", response_model=EnhanceSummaryResponse)
async def enhance_summary(
    body: EnhanceSummaryRequest,
    provider: AIProvider = Depends(get_ai_provider),
):
    if not settings.ai_configured:
        raise AppError("AI_NOT_CONFIGURED", "AI features aren't configured. Set AI_PROVIDER and AI_API_KEY to enable them.", 503)

    if not body.summary.strip() and not body.skills and not body.experience:
        raise AppError(
            "INSUFFICIENT_PROFILE",
            "Provide an existing summary, skills, or experience to generate a summary from.",
            422,
        )

    enhanced = await provider.enhance_summary(body.model_dump())
    return EnhanceSummaryResponse(enhanced_summary=enhanced)


@router.post("/rewrite-bullet", response_model=RewriteBulletResponse)
async def rewrite_bullet(
    body: RewriteBulletRequest,
    provider: AIProvider = Depends(get_ai_provider),
):
    if not settings.ai_configured:
        raise AppError("AI_NOT_CONFIGURED", "AI features aren't configured. Set AI_PROVIDER and AI_API_KEY to enable them.", 503)

    if not body.bullet.strip():
        raise AppError("VALIDATION_ERROR", "bullet is required.", 422)

    improved = await provider.rewrite_bullet(body.model_dump())
    return RewriteBulletResponse(improved=improved)

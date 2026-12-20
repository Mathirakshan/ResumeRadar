"""
Auth API Router supporting Supabase Auth (when configured) or
real local SQLite + scrypt + HS256 JWT authentication.
"""
from fastapi import APIRouter, Header

from app.config import settings
from app.models.requests import LoginRequest, SignUpRequest
from app.models.responses import AuthConfigResponse, AuthResponse, AuthUser
from app.services import auth_service

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.get("/config", response_model=AuthConfigResponse)
async def get_auth_config():
    """Return public authentication mode & Supabase client config (never secrets)."""
    is_sb = settings.supabase_configured
    return AuthConfigResponse(
        supabase_configured=is_sb,
        auth_mode="supabase" if is_sb else "local_jwt",
        supabase_url=settings.supabase_url if is_sb else None,
        supabase_anon_key=settings.supabase_anon_key if is_sb else None,
    )


@router.post("/signup", response_model=AuthResponse, status_code=201)
async def signup(req: SignUpRequest):
    return await auth_service.signup_user(req.email, req.password, req.name)


@router.post("/login", response_model=AuthResponse)
async def login(req: LoginRequest):
    return await auth_service.login_user(req.email, req.password)


@router.get("/me", response_model=AuthUser)
async def get_me(authorization: str | None = Header(default=None)):
    return await auth_service.get_current_user(authorization)


@router.post("/logout")
async def logout():
    return {"success": True, "message": "Signed out."}

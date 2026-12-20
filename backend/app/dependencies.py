"""
Shared FastAPI dependencies. Currently just re-exports the AI provider
factory so routes/tests can override it via app.dependency_overrides if
needed — kept here rather than importing services.ai_provider directly
everywhere, to keep a single seam for future dependencies (e.g. auth,
rate-limit state) without having to touch every route.
"""
from app.services.ai_provider import get_ai_provider  # noqa: F401

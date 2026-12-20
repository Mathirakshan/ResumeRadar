# ResumeRadar

Production-ready ATS resume analyzer, job description matcher, AI bullet/summary rewriter, and live DOCX resume builder.

## Structure

- `backend/` — Hardened **FastAPI** API (`v2.0.0`) with:
  - Safe PDF/DOCX in-memory parsing (magic-byte checks, DOCX archive & zip-bomb validation, streaming upload size cap)
  - `POST /analyze` (file upload) and `POST /analyze-text` (pasted text) backed by strict Pydantic schemas
  - `POST /api/resume/extract` and `POST /api/resume/export-docx` (real single-column ATS Word export)
  - `POST /enhance-summary` and `POST /rewrite-bullet` (prompt-injection-filtered OpenAI-compatible AI provider with shared HTTP client)
  - Real auth (`GET /api/auth/config`, `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`) using Supabase Auth when configured or local SQLite + salted `scrypt` + signed HS256 JWT
  - Security headers, `X-Request-ID` tracing, structured logging (JSON in production), and per-IP sliding-window rate limiting
  - Split `requirements.txt` (prod) / `requirements-dev.txt` (tests/lint), hardened non-root `Dockerfile` with `HEALTHCHECK`, and `.dockerignore`
- `web/` — Redesigned **Next.js 16 + Tailwind CSS v4 + BoardUI** frontend with automatic Light/Dark mode, responsive floating sidebar shell, and full backend integration:
  - `/` — Overview command center & recent scans
  - `/analyze` — PDF/DOCX upload or text paste, role presets, toggleable diagnostics, explainable report tabs
  - `/builder` — Live ATS Resume Builder with AI Enhance / Bullet Rewrite, print-to-PDF, and server-side DOCX export
  - `/history` — Searchable local scan history
  - `/auth` — Real Sign In / Sign Up with JWT verification
  - `/settings` — Live API health check, appearance toggle, and local data management
- `frontend/` — Previous static HTML/CSS/JS frontend retained as a backup.

## Quick start (local)

From `ResumeRadar-final/`:

```bash
python run.py
```

This starts:
- Backend API: `http://localhost:8000` (Swagger docs at `/docs` in development)
- Frontend (Next.js + BoardUI): `http://localhost:3000`

### Or run manually

```bash
# Backend
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate   |   macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000

# Frontend
cd web
cp .env.example .env.local
npm install
npm run dev
```

## Production Deployment (Docker Compose)

1. Copy `backend/.env.example` to `backend/.env` and set production values:
   - `AUTH_SECRET_KEY` (strong random secret for JWT signing, or configure `SUPABASE_URL` + `SUPABASE_ANON_KEY`)
   - `CORS_ORIGINS` (your deployed frontend origin)
   - Optional: `AI_PROVIDER=openai_compatible`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`
2. Build and start both services:

```bash
docker compose up --build -d
```

- Web app: `http://localhost:3000`
- Backend API: `http://localhost:8000/health`

## Verification

```bash
# Backend tests & lint
cd backend
pytest -v
ruff check app

# Frontend type-check & production build
cd web
npx tsc --noEmit
npm run build
```

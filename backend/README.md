# ResumeRadar Backend

FastAPI backend for resume/ATS analysis and AI-assisted rewriting.
No authentication — this spec didn't call for it (see Known Limitations).

## 1. Purpose

Replaces the frontend's hardcoded demo data with real analysis: actual
PDF/DOCX text extraction, a normalized skill-matching engine, an
explainable weighted scoring model, and optional AI-powered summary/bullet
rewriting. Works fully without an AI key — only the two AI endpoints are
gated behind one.

## 2. Architecture

```
app/
  main.py            FastAPI app, CORS, router registration, error handlers
  config.py           Settings loaded from environment variables
  dependencies.py      Shared FastAPI dependencies
  api/                 Thin route handlers (health, analyze, rewrite, resume)
  core/                 Cross-cutting concerns: errors, logging, security
  models/                Pydantic request/response schemas
  services/                Business logic (parsing, scoring, AI, etc.)
  data/                     skills.json, role_profiles.json, course_catalog.json
tests/                 pytest suite — see "Running tests" below
```

Route handlers stay thin; all logic lives in `services/`. See
`app/services/scoring.py` for the fully documented scoring formulas.

## 3. Installation

```bash
cd backend
python -m venv .venv
source .venv/bin/activate       
pip install -r requirements.txt
cp .env.example .env
```

## 4. Environment variables

See `.env.example` for the full list with defaults. Nothing requires an
AI key to run — leave `AI_PROVIDER=none` and `/health` + `/analyze` work
fully; `/enhance-summary` and `/rewrite-bullet` return a clean `503`.

## 5. Running locally

```bash
uvicorn app.main:app --reload --port 8000
# or:
./start.sh
```

Interactive API docs at `http://localhost:8000/docs`.

## 6. Running tests

```bash
pip install -r requirements-dev.txt   # adds reportlab, used only to build test PDF fixtures
pytest -v
```

**Actually run during development, not just written:** 51/51 tests pass,
`ruff check app tests` is clean. See "Test results" below for the exact run.

## 7. API endpoint examples

### `GET /health`
```bash
curl http://localhost:8000/health
# {"status":"ok","service":"resumeradar-backend","version":"1.0.0"}
```

### `POST /analyze`
```bash
curl -X POST http://localhost:8000/analyze \
  -F "resume=@resume.pdf" \
  -F "job_description=Full Stack Developer: React, Node.js, MongoDB"
```
Returns the full shape in `app/models/responses.py` — scores, matched/missing
skills, tips, career paths, ATS checklist, score breakdown, metadata. Only
`resume` and `job_description` are required; `include_ats`, `include_courses`,
`include_career_paths`, `include_rewriter`, `include_interview_questions` are
optional booleans (see spec defaults).

### `POST /enhance-summary` (requires AI_PROVIDER configured)
```bash
curl -X POST http://localhost:8000/enhance-summary \
  -H "Content-Type: application/json" \
  -d '{"name":"Alex","role":"Full Stack Developer","skills":["React","Node.js"]}'
```

### `POST /rewrite-bullet` (requires AI_PROVIDER configured)
```bash
curl -X POST http://localhost:8000/rewrite-bullet \
  -H "Content-Type: application/json" \
  -d '{"bullet":"Worked on a website using React.","role":"Frontend Developer"}'
```

## 8. Supported file types

`.pdf` and `.docx`, 5MB max by default (`MAX_UPLOAD_SIZE_MB`). `.doc`
(legacy binary Word) is explicitly rejected with a clear `415` — there's
no reliable pure-Python parser for the old binary format, and silently
mangling it would be worse than refusing it. Validation layers, in order:
extension → MIME type (weak signal only, many clients send generic
`application/octet-stream`) → magic-byte sniffing (`%PDF-` / `PK\x03\x04`)
→ actual parse → minimum extracted word count (catches scanned/image-only
PDFs that "succeed" but yield no usable text).

## 9. AI provider configuration

`AI_PROVIDER=openai_compatible` + `AI_API_KEY` + `AI_BASE_URL` (defaults to
OpenAI) + `AI_MODEL`. The app depends only on the `AIProvider` abstract
class in `app/services/ai_provider.py` — swapping providers (Anthropic,
a self-hosted OpenAI-compatible endpoint, etc.) means writing one new class
there, nothing else in the app changes.

## 10. Deterministic fallback behavior

`/analyze` never requires AI — tips, career paths, interview questions, and
courses are all generated deterministically from the skill-matching engine
and a static question/course bank. If `AI_PROVIDER` *is* configured,
`analyzer.py` optionally calls `generate_recommendations()` for sharper
tips; on any failure (timeout, rate limit, bad response) it silently falls
back to the deterministic tips rather than failing the whole request.
`ai_powered` in the response is only ever `true` when that AI call actually
succeeded and was actually used — never set speculatively.

## 11. Security and privacy

- Resumes are processed in memory only; nothing is written to disk
  (verified in `tests/test_security.py::test_uploaded_file_is_not_persisted_to_disk`).
- No data is retained after the response is sent — no database, no file
  store.
- Resume/JD content is sent to the AI provider only when you've configured
  one and only for that specific request; `app/core/security.py` strips
  likely prompt-injection phrases before that call.
- API keys are read from environment variables only, never logged, never
  returned in any response (tested).
- Errors use a consistent `{success, error: {code, message}}` shape;
  unexpected exceptions are logged server-side only — clients get a
  generic "Something went wrong on our end." (`app/core/errors.py`).
- CORS origins are configurable (`CORS_ORIGINS`), not wildcard by default.

## 12. Deployment

**Docker:**
```bash
docker build -t resumeradar-backend .
docker run -p 8000:8000 --env-file .env resumeradar-backend
```
Non-root user, uses `$PORT`. **Not verified in this environment** — no
Docker daemon was available in the sandbox this was built in. Reviewed
carefully but build it yourself before trusting it in production.

**Render / Railway / Fly.io:** any of these can run `./start.sh` directly
(reads `$PORT`) or build from the `Dockerfile`. No database or other
stateful dependency to provision.

## 13. Frontend configuration

The frontend's `main.js` resolves its backend URL as:
```javascript
const API_BASE_URL =
  window.RESUMERADAR_API_URL ||
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:8000'
    : '');
```
Set `window.RESUMERADAR_API_URL = 'https://your-deployed-backend'` in a
`<script>` tag before `main.js` loads to point a deployed frontend at this
backend. Locally, no configuration is needed — both default to
`localhost:8000`.

If the backend is unreachable, the frontend falls back to its own local,
in-browser scoring engine (not this backend's logic, but also not fake
static demo data) and visibly tags the result `source: "local-fallback"`.
If the backend *is* reachable but rejects the request (bad file, missing
field), that real error is shown to the user — it is never silently
replaced with a fabricated result.

## 14. Known limitations

- **No authentication.** The spec this backend was built from doesn't
  define any auth endpoints, so there are none. The frontend's login page
  has nothing to talk to here.
- **Required vs. preferred skills aren't distinguished.** The job
  description parser is deterministic (skill-dictionary matching, not
  NLP), so it can't reliably tell "required" from "nice-to-have" skills in
  free-text JDs. All extracted JD skills are weighted equally (100%
  required) rather than the spec's suggested 70/30 split — that split
  needs either a structured JD input or an AI-based extraction step, which
  isn't wired into `/analyze` itself (only into the optional tips).
- **Salary data is never fabricated** — `salary_range` always returns
  nulls with `source: "not_available"`, as required. No real salary data
  source is connected.
- **`.doc` (legacy binary Word) isn't supported.** No reliable pure-Python
  parser exists for it; rejected with a clear `415` rather than silently
  producing garbage text.
- **Docker build wasn't tested** in this environment (no Docker daemon
  available) — reviewed by hand but verify before production use.
- **Scanned/image-only PDFs** correctly fail extraction (returns a clear
  `422`) since there's no OCR step — `pypdf` only extracts embedded text.

## Test results

Last run in this environment:
```
51 passed, 2 warnings in 0.97s
ruff check app tests → All checks passed!
```
Covers: health (3), file parsing incl. PDF/DOCX/empty/oversized/unsupported/
legacy-.doc (8), skill extraction incl. aliases/word-boundaries/C++/dedup (9),
scoring incl. bounds and breakdown consistency (7), full `/analyze` API incl.
validation and error-schema consistency (8), `/enhance-summary` +
`/rewrite-bullet` incl. mocked-provider and prompt-injection-shaped input (8),
security incl. no-file-persistence, CORS, no-key-leakage (8).

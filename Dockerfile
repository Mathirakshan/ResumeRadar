# Single-container production image running BOTH:
#   - FastAPI backend internally on http://127.0.0.1:8000
#   - Next.js + BoardUI frontend publicly on http://0.0.0.0:${PORT:-3000}
# Ideal for Render (single Web Service), Railway, Fly.io, or any Docker host.

FROM node:20-slim AS web-builder
WORKDIR /app/web
ENV NEXT_TELEMETRY_DISABLED=1
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

FROM node:20-slim AS runner
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=10000 \
    HOSTNAME=0.0.0.0 \
    BACKEND_API_URL=http://127.0.0.1:8000 \
    APP_ENV=production \
    DOCS_ENABLED=false \
    LOG_FORMAT=json

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 python3-venv \
  && rm -rf /var/lib/apt/lists/* \
  && python3 -m venv /opt/venv

ENV PATH="/opt/venv/bin:$PATH"

WORKDIR /app

# Install FastAPI backend (production dependencies only)
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend/app ./backend/app

# Copy Next.js standalone bundle + static assets
COPY --from=web-builder /app/web/public ./web/public
COPY --from=web-builder /app/web/.next/standalone ./web/
COPY --from=web-builder /app/web/.next/static ./web/.next/static

COPY scripts/start-all.sh ./start-all.sh
RUN sed -i 's/\r$//' ./start-all.sh && chmod +x ./start-all.sh

EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python3 -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.getenv(\"PORT\", \"10000\")}/api/health', timeout=4)" || exit 1

CMD ["./start-all.sh"]

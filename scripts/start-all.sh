#!/usr/bin/env bash
set -euo pipefail

WEB_PORT="${PORT:-10000}"
API_PORT=8000

echo "[resumeradar] Starting FastAPI backend on 127.0.0.1:${API_PORT}..."
(
  cd /app/backend
  exec /opt/venv/bin/uvicorn app.main:app \
    --host 127.0.0.1 \
    --port "${API_PORT}" \
    --proxy-headers \
    --forwarded-allow-ips="*"
) &
API_PID=$!

cleanup() {
  echo "[resumeradar] Shutting down..."
  kill "${API_PID}" "${WEB_PID:-}" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap cleanup SIGTERM SIGINT

# Wait briefly for FastAPI /health before accepting traffic
for i in $(seq 1 30); do
  if python3 -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:${API_PORT}/health', timeout=1)" >/dev/null 2>&1; then
    echo "[resumeradar] FastAPI backend is healthy."
    break
  fi
  sleep 0.5
done

echo "[resumeradar] Starting Next.js web server on 0.0.0.0:${WEB_PORT}..."
cd /app/web
PORT="${WEB_PORT}" HOSTNAME="0.0.0.0" BACKEND_API_URL="http://127.0.0.1:${API_PORT}" node server.js &
WEB_PID=$!

# Exit if either process crashes
wait -n "${API_PID}" "${WEB_PID}"
EXIT_CODE=$?
cleanup
exit "${EXIT_CODE}"

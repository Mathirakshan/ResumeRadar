/**
 * Production launcher for Node.js hosts (e.g. Render `yarn start`).
 * - Always starts the Next.js server bound to `0.0.0.0:${PORT || 3000}`.
 * - Optionally spawns FastAPI on `127.0.0.1:8000` IF uvicorn is installed
 *   (never crashes the web server when Python/uvicorn is unavailable).
 */
import { existsSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const backendDir = path.join(rootDir, "backend");
const webDir = path.join(rootDir, "web");
const isWin = process.platform === "win32";
const port = process.env.PORT || "3000";

function findPythonWithUvicorn() {
  const candidates = [
    path.join(backendDir, ".venv", "Scripts", "python.exe"),
    path.join(backendDir, ".venv", "bin", "python"),
    "python3",
    "python",
  ];
  for (const bin of candidates) {
    if (bin.includes(path.sep) && !existsSync(bin)) continue;
    const probe = spawnSync(bin, ["-c", "import uvicorn"], {
      stdio: "ignore",
      shell: false,
    });
    if (probe.status === 0) return bin;
  }
  return null;
}

const children = [];

function shutdown(signal) {
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

const pythonBin = findPythonWithUvicorn();
if (pythonBin) {
  console.log(`[start] Starting FastAPI backend with ${pythonBin} on 127.0.0.1:8000`);
  const backend = spawn(
    pythonBin,
    ["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
    {
      cwd: backendDir,
      stdio: "inherit",
      env: { ...process.env, APP_ENV: process.env.APP_ENV || "production" },
    }
  );
  backend.on("exit", (code) => {
    console.warn(`[start] FastAPI backend exited with code ${code}. Next.js server remains running.`);
  });
  children.push(backend);
} else {
  console.warn(
    "[start] uvicorn not found in Python environment — skipping local FastAPI spawn. " +
      "Set BACKEND_API_URL to your deployed FastAPI service or use the root Dockerfile to run both together."
  );
}

console.log(`[start] Starting Next.js web server on 0.0.0.0:${port}`);
const webEnv = {
  ...process.env,
  NODE_ENV: "production",
  PORT: port,
  HOSTNAME: "0.0.0.0",
  BACKEND_API_URL: process.env.BACKEND_API_URL || "http://127.0.0.1:8000",
};

const nextBin = path.join(webDir, "node_modules", ".bin", isWin ? "next.cmd" : "next");
const web = existsSync(nextBin)
  ? spawn(nextBin, ["start", "-H", "0.0.0.0", "-p", port], {
      cwd: webDir,
      stdio: "inherit",
      shell: isWin,
      env: webEnv,
    })
  : spawn(isWin ? "npx.cmd" : "npx", ["next", "start", "-H", "0.0.0.0", "-p", port], {
      cwd: webDir,
      stdio: "inherit",
      shell: isWin,
      env: webEnv,
    });

children.push(web);
web.on("exit", (code) => {
  shutdown("SIGTERM");
  process.exit(code ?? 0);
});

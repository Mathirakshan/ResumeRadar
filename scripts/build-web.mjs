/**
 * Builds the Next.js production app inside ./web when invoked from the repo root.
 * With `--if-missing`, skips rebuilding if `./web/.next/BUILD_ID` already exists
 * (handy for Render default Build Command `yarn install`).
 */
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const webDir = path.join(rootDir, "web");
const buildIdPath = path.join(webDir, ".next", "BUILD_ID");
const onlyIfMissing = process.argv.includes("--if-missing");

// Skip inside Docker builds where web is built in its own layer.
if (process.env.SKIP_WEB_POSTINSTALL === "1") {
  process.exit(0);
}

if (onlyIfMissing && existsSync(buildIdPath)) {
  console.log("[build-web] web/.next/BUILD_ID exists — skipping rebuild.");
  process.exit(0);
}

const isWin = process.platform === "win32";
const npmCmd = isWin ? "npm.cmd" : "npm";

function run(cmd, args) {
  const res = spawnSync(cmd, args, {
    cwd: webDir,
    stdio: "inherit",
    shell: isWin,
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

console.log("[build-web] Installing dependencies in ./web...");
run(npmCmd, ["ci", "--no-audit", "--no-fund"]);

console.log("[build-web] Building Next.js production bundle...");
run(npmCmd, ["run", "build"]);

console.log("[build-web] Done.");

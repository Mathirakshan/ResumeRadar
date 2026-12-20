import { proxyJson } from "@/lib/server-proxy";

export const runtime = "nodejs";

export async function GET() {
  return proxyJson("/health", { method: "GET" });
}

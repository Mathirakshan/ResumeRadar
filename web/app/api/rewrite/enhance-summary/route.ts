import { NextRequest } from "next/server";
import { proxyJson } from "@/lib/server-proxy";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.text();
  return proxyJson("/enhance-summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

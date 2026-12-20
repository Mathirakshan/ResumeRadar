import { NextRequest, NextResponse } from "next/server";
import { proxyJson } from "@/lib/server-proxy";

export const runtime = "nodejs";

const ALLOWED_GET = new Set(["config", "me"]);
const ALLOWED_POST = new Set(["login", "signup", "logout"]);

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ action: string }> }
) {
  const { action } = await context.params;
  if (!ALLOWED_GET.has(action)) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Route not found." } },
      { status: 404 }
    );
  }
  const authHeader = req.headers.get("authorization");
  const headers: Record<string, string> = {};
  if (authHeader) headers.Authorization = authHeader;
  return proxyJson(`/api/auth/${action}`, { method: "GET", headers });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ action: string }> }
) {
  const { action } = await context.params;
  if (!ALLOWED_POST.has(action)) {
    return NextResponse.json(
      { success: false, error: { code: "NOT_FOUND", message: "Route not found." } },
      { status: 404 }
    );
  }
  const body = await req.text();
  return proxyJson(`/api/auth/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body || undefined,
  });
}

import { NextRequest } from "next/server";
import { proxyBinary } from "@/lib/server-proxy";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.text();
  return proxyBinary("/api/resume/export-docx", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

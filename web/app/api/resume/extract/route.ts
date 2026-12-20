import { NextRequest } from "next/server";
import { proxyJson } from "@/lib/server-proxy";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  return proxyJson("/api/resume/extract", {
    method: "POST",
    body: formData,
  });
}

import { NextResponse } from "next/server";

const BACKEND_BASE = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

export function backendUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${BACKEND_BASE}${normalized}`;
}

export async function proxyJson(
  path: string,
  init: RequestInit = {}
): Promise<NextResponse> {
  try {
    const res = await fetch(backendUrl(path), {
      ...init,
      cache: "no-store",
    });
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") || "application/json",
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "BACKEND_UNAVAILABLE",
          message:
            "Unable to reach the analysis service. Please ensure the backend server is running and try again.",
        },
      },
      { status: 503 }
    );
  }
}

export async function proxyBinary(
  path: string,
  init: RequestInit = {}
): Promise<NextResponse> {
  try {
    const res = await fetch(backendUrl(path), {
      ...init,
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text();
      return new NextResponse(text, {
        status: res.status,
        headers: {
          "Content-Type": res.headers.get("content-type") || "application/json",
        },
      });
    }
    const buf = await res.arrayBuffer();
    const headers = new Headers();
    headers.set(
      "Content-Type",
      res.headers.get("content-type") || "application/octet-stream"
    );
    const cd = res.headers.get("content-disposition");
    if (cd) headers.set("Content-Disposition", cd);
    headers.set("Cache-Control", "no-store");
    return new NextResponse(buf, { status: res.status, headers });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "BACKEND_UNAVAILABLE",
          message:
            "Unable to reach the export service. Please try again in a moment.",
        },
      },
      { status: 503 }
    );
  }
}

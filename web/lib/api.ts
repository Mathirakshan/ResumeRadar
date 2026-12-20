import type {
  AnalyzeResponse,
  AuthConfigResponse,
  AuthResponse,
  AuthUser,
  HealthResponse,
  ResumeBuilderData,
} from "@/lib/types";

/**
 * Use an explicit NEXT_PUBLIC_API_URL when configured for direct cross-origin
 * calls; otherwise route through Next.js same-origin /api/* handlers so local
 * dev, mobile LAN previews, Docker, and Vercel work without CORS or localhost errors.
 */
const DIRECT_API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
export const API_BASE_URL = DIRECT_API_BASE || "";

function endpoint(proxyPath: string, directPath: string): string {
  return DIRECT_API_BASE ? `${DIRECT_API_BASE}${directPath}` : proxyPath;
}

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const data = await res.json();
    if (data?.error?.message) {
      return new ApiError(
        data.error.code || "API_ERROR",
        data.error.message,
        res.status
      );
    }
    if (data?.detail) {
      return new ApiError("API_ERROR", String(data.detail), res.status);
    }
  } catch {
    // Non-JSON response
  }
  return new ApiError(
    "HTTP_ERROR",
    `Request failed with status ${res.status}.`,
    res.status
  );
}

async function requestJson<T>(
  url: string,
  init: RequestInit = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      "Unable to reach the ResumeRadar service right now. Please try again in a moment.",
      0
    );
  }
  if (!res.ok) {
    throw await parseError(res);
  }
  return (await res.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>(endpoint("/api/health", "/health"), {
    cache: "no-store",
  });
}

export interface AnalyzeOptions {
  include_ats: boolean;
  include_courses: boolean;
  include_career_paths: boolean;
  include_rewriter: boolean;
  include_interview_questions: boolean;
}

export function analyzeFile(
  file: File,
  jobDescription: string,
  options: AnalyzeOptions
): Promise<AnalyzeResponse> {
  const form = new FormData();
  form.append("resume", file);
  form.append("job_description", jobDescription);
  form.append("include_ats", String(options.include_ats));
  form.append("include_courses", String(options.include_courses));
  form.append("include_career_paths", String(options.include_career_paths));
  form.append("include_rewriter", String(options.include_rewriter));
  form.append(
    "include_interview_questions",
    String(options.include_interview_questions)
  );
  return requestJson<AnalyzeResponse>(endpoint("/api/analyze", "/analyze"), {
    method: "POST",
    body: form,
  });
}

export function analyzeText(
  resumeText: string,
  jobDescription: string,
  options: AnalyzeOptions
): Promise<AnalyzeResponse> {
  return requestJson<AnalyzeResponse>(
    endpoint("/api/analyze-text", "/analyze-text"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        resume_text: resumeText,
        job_description: jobDescription,
        ...options,
      }),
    }
  );
}

export function extractResumeFile(file: File): Promise<{
  success: boolean;
  text: string;
  file_type: string;
  page_count: number | null;
  characters: number;
  word_count: number;
}> {
  const form = new FormData();
  form.append("resume", file);
  return requestJson(endpoint("/api/resume/extract", "/api/resume/extract"), {
    method: "POST",
    body: form,
  });
}

export async function exportResumeDocx(
  payload: ResumeBuilderData
): Promise<{ blob: Blob; filename: string }> {
  let res: Response;
  try {
    res = await fetch(
      endpoint("/api/resume/export-docx", "/api/resume/export-docx"),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }
    );
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      "Unable to reach the export service right now. Please try again in a moment.",
      0
    );
  }
  if (!res.ok) {
    throw await parseError(res);
  }
  const cd = res.headers.get("content-disposition") || "";
  const match = cd.match(/filename="([^"]+)"/);
  const filename = match?.[1] || "ResumeRadar_Resume.docx";
  const blob = await res.blob();
  return { blob, filename };
}

export function enhanceSummary(payload: {
  name: string;
  role: string;
  summary: string;
  skills: string[];
  experience: { title: string; company: string; desc: string }[];
}): Promise<{ success: boolean; enhanced_summary: string }> {
  return requestJson(
    endpoint("/api/rewrite/enhance-summary", "/enhance-summary"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
}

export function rewriteBullet(payload: {
  bullet: string;
  role: string;
  context: string;
}): Promise<{ success: boolean; improved: string }> {
  return requestJson(endpoint("/api/rewrite/bullet", "/rewrite-bullet"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function fetchAuthConfig(): Promise<AuthConfigResponse> {
  return requestJson<AuthConfigResponse>(
    endpoint("/api/auth/config", "/api/auth/config"),
    { cache: "no-store" }
  );
}

export function loginAccount(
  email: string,
  password: string
): Promise<AuthResponse> {
  return requestJson<AuthResponse>(
    endpoint("/api/auth/login", "/api/auth/login"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }
  );
}

export function signupAccount(
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  return requestJson<AuthResponse>(
    endpoint("/api/auth/signup", "/api/auth/signup"),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    }
  );
}

export function fetchCurrentUser(token: string): Promise<AuthUser> {
  return requestJson<AuthUser>(endpoint("/api/auth/me", "/api/auth/me"), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
}

export function logoutAccount(): Promise<{ success: boolean }> {
  return requestJson(endpoint("/api/auth/logout", "/api/auth/logout"), {
    method: "POST",
  });
}

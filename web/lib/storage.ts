import type { AuthUser, ResumeBuilderData, StoredScan } from "@/lib/types";

const SCANS_KEY = "resumeradar.scans.v1";
const BUILDER_KEY = "resumeradar.builder.v1";
const AUTH_TOKEN_KEY = "resumeradar.auth.token.v1";
const AUTH_USER_KEY = "resumeradar.auth.user.v1";
const ACTIVE_SCAN_KEY = "resumeradar.active_scan.v1";

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadScans(): StoredScan[] {
  if (typeof window === "undefined") return [];
  return safeParse<StoredScan[]>(window.localStorage.getItem(SCANS_KEY), []);
}

export function saveScan(scan: StoredScan): StoredScan[] {
  const existing = loadScans().filter((s) => s.id !== scan.id);
  const next = [scan, ...existing].slice(0, 25);
  window.localStorage.setItem(SCANS_KEY, JSON.stringify(next));
  window.localStorage.setItem(ACTIVE_SCAN_KEY, scan.id);
  return next;
}

export function deleteScan(id: string): StoredScan[] {
  const next = loadScans().filter((s) => s.id !== id);
  window.localStorage.setItem(SCANS_KEY, JSON.stringify(next));
  return next;
}

export function clearScans(): void {
  window.localStorage.removeItem(SCANS_KEY);
  window.localStorage.removeItem(ACTIVE_SCAN_KEY);
}

export function setActiveScanId(id: string): void {
  window.localStorage.setItem(ACTIVE_SCAN_KEY, id);
}

export function getActiveScanId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(ACTIVE_SCAN_KEY);
}

export function loadBuilderDraft(fallback: ResumeBuilderData): ResumeBuilderData {
  if (typeof window === "undefined") return fallback;
  return safeParse<ResumeBuilderData>(
    window.localStorage.getItem(BUILDER_KEY),
    fallback
  );
}

export function saveBuilderDraft(data: ResumeBuilderData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(BUILDER_KEY, JSON.stringify(data));
}

export function loadAuthSession(): { token: string | null; user: AuthUser | null } {
  if (typeof window === "undefined") return { token: null, user: null };
  return {
    token: window.localStorage.getItem(AUTH_TOKEN_KEY),
    user: safeParse<AuthUser | null>(window.localStorage.getItem(AUTH_USER_KEY), null),
  };
}

export function saveAuthSession(token: string, user: AuthUser): void {
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.localStorage.removeItem(AUTH_USER_KEY);
}

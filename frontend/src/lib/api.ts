const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");

function readCookie(name: string): string | null {
  const prefix = name + "=";
  const item = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : null;
}

export class ApiError extends Error {
  status: number;
  /** Field-level errors from DRF, e.g. { title: ["..."] } */
  fields: Record<string, string[]>;
  constructor(message: string, status: number, fields: Record<string, string[]> = {}) { super(message); this.status = status; this.fields = fields; }
}

export function fieldErrors(payload: unknown): Record<string, string[]> {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return {};
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(payload as Record<string, unknown>)) {
    if (k === "detail") continue;
    if (Array.isArray(v)) out[k] = v.map((x) => (typeof x === "string" ? x : JSON.stringify(x)));
    else if (typeof v === "string") out[k] = [v];
    else if (v && typeof v === "object") out[k] = Object.values(v as Record<string, unknown>).flat().map(String);
  }
  return out;
}

export const API_ORIGIN = API_BASE.replace(/\/api\/v1$/, "");
export function csrfToken() { return readCookie("csrftoken"); }
export { API_BASE };

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers);
  // FormData sets its own multipart boundary header.
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    const csrf = readCookie("csrftoken");
    if (csrf) headers.set("X-CSRFToken", csrf);
  }
  const response = await fetch(`${API_BASE}${path}`, { ...options, method, headers, credentials: "include" });
  if (response.status === 204) return undefined as T;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = payload.detail || Object.values(payload).flat().join(" ") || "خطایی رخ داد. دوباره تلاش کنید.";
    throw new ApiError(String(detail), response.status, fieldErrors(payload));
  }
  return payload as T;
}

export async function initializeCsrf(): Promise<void> {
  await api<{ detail: string }>("/auth/csrf/");
}

export type CurrentUser = {
  id: string; mobile: string; first_name: string; last_name: string;
  email: string; mobile_verified_at: string | null; is_staff?: boolean;
  profile: { avatar_url: string } | null;
};

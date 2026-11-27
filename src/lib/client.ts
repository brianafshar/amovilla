"use client";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message?: string) {
    super(message ?? code);
  }
}

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...(rest.headers ?? {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    credentials: "same-origin",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "error", data.message);
  return data as T;
}

import type { Dict } from "@/i18n";

/** Turn any thrown error into a human message that says what happened and what to do next. */
export function errorText(e: unknown, t: Dict): string {
  if (e instanceof ApiError) {
    const m = (t.errors as Record<string, string>)[e.code];
    if (m) return m;
    if (e.status === 401) return t.errors.unauthorized;
    if (e.status === 403) return t.errors.forbidden;
    return t.errors.generic;
  }
  if (e instanceof TypeError) return t.errors.network; // fetch failed
  return t.errors.generic;
}

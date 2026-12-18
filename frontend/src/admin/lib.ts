import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE, ApiError, api, csrfToken, fieldErrors } from "../lib/api";

export type Page<T> = { count: number; results: T[] };
export const A = (path: string) => `/admin${path}`;

/** Fetch every row of a paginated admin list (lookups for selects). */
export async function listAll<T>(path: string): Promise<T[]> {
  const sep = path.includes("?") ? "&" : "?";
  const r = await api<Page<T> | T[]>(`${A(path)}${sep}page_size=500`);
  return Array.isArray(r) ? r : r.results;
}

export function useList<T>(path: string, params: Record<string, string | number | undefined> = {}) {
  const [data, setData] = useState<Page<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const key = JSON.stringify(params);
  const seq = useRef(0);
  const reload = useCallback(() => {
    const id = ++seq.current;
    setLoading(true); setError("");
    const q = new URLSearchParams();
    Object.entries(JSON.parse(key) as Record<string, string | number>).forEach(([k, v]) => { if (v !== undefined && v !== "") q.set(k, String(v)); });
    api<Page<T> | T[]>(`${A(path)}${q.toString() ? "?" + q : ""}`)
      .then((r) => { if (id === seq.current) setData(Array.isArray(r) ? { count: r.length, results: r } : r); })
      .catch((e) => { if (id === seq.current) setError(e instanceof ApiError ? e.message : "دریافت اطلاعات ناموفق بود."); })
      .finally(() => { if (id === seq.current) setLoading(false); });
  }, [path, key]);
  useEffect(() => { reload(); }, [reload]);
  return { data, loading, error, reload };
}

/** Multipart upload with progress (fetch cannot report upload progress). */
export function uploadForm<T>(path: string, form: FormData, onProgress?: (pct: number) => void, method: "POST" | "PATCH" = "POST"): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, `${API_BASE}${A(path)}`);
    xhr.withCredentials = true;
    const token = csrfToken();
    if (token) xhr.setRequestHeader("X-CSRFToken", token);
    xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
    xhr.onerror = () => reject(new ApiError("ارتباط با سرور برقرار نشد.", 0));
    xhr.onload = () => {
      let payload: unknown = {};
      try { payload = JSON.parse(xhr.responseText || "{}"); } catch { /* non-JSON error page */ }
      if (xhr.status >= 200 && xhr.status < 300) return resolve(payload as T);
      const fields = fieldErrors(payload);
      const detail = (payload as { detail?: string })?.detail || Object.values(fields).flat().join(" ") || (xhr.status === 413 ? "حجم فایل زیاد است." : "آپلود ناموفق بود.");
      reject(new ApiError(detail, xhr.status, fields));
    };
    xhr.send(form);
  });
}

export const SECTION_LABEL: Record<string, string> = { short_stay: "اجاره کوتاه‌مدت", rent: "رهن و اجاره", sale: "خرید و فروش" };
export const SECTION_OPTIONS = Object.entries(SECTION_LABEL).map(([value, label]) => ({ value, label }));
export const STATUS_LABEL: Record<string, string> = { draft: "پیش‌نویس", active: "فعال", inactive: "غیرفعال", sold: "فروخته‌شده", rented: "اجاره‌داده‌شده", archived: "بایگانی" };
export const VIEWING_STATUS: Record<string, string> = { new: "جدید", reviewing: "در انتظار بررسی", coordinating: "در حال هماهنگی", scheduled: "زمان تأیید شد", done: "بازدید انجام شد", cancelled: "لغو شد", closed: "بسته شد" };
export const BOOKING_STATUS: Record<string, string> = { pending_payment: "در انتظار پرداخت", confirmed: "پرداخت‌شده", cancelled: "لغوشده", expired: "منقضی‌شده" };
export const INTEREST_LABEL: Record<string, string> = { "": "ثبت نشده", interested: "علاقه‌مندم", needs_review: "نیاز به بررسی بیشتر", not_interested: "تمایلی ندارم" };

const fa = new Intl.NumberFormat("fa-IR");
export const faN = (n: number | string | null | undefined) => (n == null || n === "" ? "—" : fa.format(Number(n)));
export function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}
/** <input type="datetime-local"> <-> ISO */
export const toLocalInput = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso); const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);
export function errMsg(e: unknown, fallback = "عملیات ناموفق بود.") { return e instanceof ApiError ? e.message : fallback; }

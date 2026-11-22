import type { Locale } from "@/i18n";

export const href = (locale: Locale, path = "") => `/${locale}${path === "/" ? "" : path}`;

/** Placeholder illustration URL (swap for real photos later). */
export const imgUrl = (seed: string, scene: string) => `/api/img/${encodeURIComponent(seed)}?k=${scene}`;

export const GALLERY_SCENES: Record<string, string[]> = {
  villa: ["villa", "sea", "forest", "villa", "city"],
  forest: ["forest", "forest", "villa", "forest", "desert"],
  sea: ["sea", "villa", "sea", "forest", "sea"],
  desert: ["desert", "city", "desert", "villa", "desert"],
  city: ["city", "city", "villa", "city", "sea"],
};

export function qs(params: Record<string, string | number | boolean | undefined | null | string[]>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "" || v === false) continue;
    sp.set(k, Array.isArray(v) ? v.join(",") : v === true ? "1" : String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export const digits = (n: number, locale: Locale) => n.toLocaleString(locale === "fa" ? "fa-IR" : "en-US", { useGrouping: false });

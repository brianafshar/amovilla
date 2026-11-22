import fa, { type Dict } from "./fa";
import en from "./en";

export const LOCALES = ["fa", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fa";

export function isLocale(v: string | undefined | null): v is Locale {
  return v === "fa" || v === "en";
}
export function getDict(locale: Locale): Dict {
  return locale === "en" ? en : fa;
}
export type { Dict };

/** Pick the localized field of a bilingual DB row: pick(row, "title", locale) -> row.title_fa | row.title_en */
export function pick<T extends Record<string, unknown>>(row: T, key: string, locale: Locale): string {
  const v = row[`${key}_${locale}`] ?? row[`${key}_fa`] ?? "";
  return String(v ?? "");
}

/** Number formatting: Persian digits in fa, latin in en. */
export function fmtNum(n: number, locale: Locale) {
  return n.toLocaleString(locale === "fa" ? "fa-IR" : "en-US");
}
export function fmtMoney(n: number, locale: Locale) {
  return fmtNum(Math.round(n), locale);
}

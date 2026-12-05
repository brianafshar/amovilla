// All dates are stored/transported as Gregorian ISO strings "YYYY-MM-DD" (calendar days, no timezone).
export const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isISO(s: unknown): s is string {
  if (typeof s !== "string" || !ISO_RE.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export function toDate(iso: string) { return new Date(iso + "T00:00:00Z"); }
export function toISO(d: Date) { return d.toISOString().slice(0, 10); }
export function addDays(iso: string, n: number) {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}
export function diffNights(a: string, b: string) {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);
}
export function todayISO() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(n.getDate()).padStart(2, "0")}`;
}
/** Persian (Jalali) formatted date, e.g. «۱۵ آذر» */
export function formatFa(iso: string, opts?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { timeZone: "UTC", day: "numeric", month: "long", ...opts }).format(toDate(iso));
}

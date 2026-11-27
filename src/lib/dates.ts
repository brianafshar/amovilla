// All dates are stored/transported as Gregorian ISO strings "YYYY-MM-DD" (calendar days, no timezone).
export const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isISO(s: unknown): s is string {
  if (typeof s !== "string" || !ISO_RE.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
export function toDate(iso: string) {
  return new Date(iso + "T00:00:00Z");
}
export function toISO(d: Date) {
  return d.toISOString().slice(0, 10);
}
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
/** Enumerate nights [checkIn, checkOut) */
export function eachNight(checkIn: string, checkOut: string) {
  const out: string[] = [];
  for (let d = checkIn; d < checkOut; d = addDays(d, 1)) out.push(d);
  return out;
}
/** 0=Sunday … 6=Saturday */
export function weekday(iso: string) {
  return toDate(iso).getUTCDay();
}
/** Iranian weekend nights: Thursday & Friday. */
export function isWeekendNight(iso: string) {
  const w = weekday(iso);
  return w === 4 || w === 5;
}
export function formatDate(iso: string, locale: "fa" | "en", opts?: Intl.DateTimeFormatOptions) {
  const tag = locale === "fa" ? "fa-IR-u-ca-persian" : "en-GB";
  return new Intl.DateTimeFormat(tag, { timeZone: "UTC", day: "numeric", month: "long", ...opts }).format(toDate(iso));
}

/** All-day iCalendar event (check-out date is exclusive, as in iCal). */
export function buildIcs(o: { uid: string; title: string; start: string; end: string; description?: string }) {
  const d = (iso: string) => iso.replace(/-/g, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rentamovilla//EN", "BEGIN:VEVENT", `UID:${o.uid}@amovilla`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d(o.start)}`, `DTEND;VALUE=DATE:${d(o.end)}`, `SUMMARY:${esc(o.title)}`, o.description ? `DESCRIPTION:${esc(o.description)}` : "", "END:VEVENT", "END:VCALENDAR"]
    .filter(Boolean).join("\r\n");
}

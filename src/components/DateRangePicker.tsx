"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toGregorian, toJalaali, jalaaliMonthLength } from "jalaali-js";
import { addDays, diffNights, formatDate, todayISO, toDate } from "@/lib/dates";
import { digits } from "@/lib/util";
import type { Locale } from "@/i18n";

export interface Range { start: string | null; end: string | null }

const FA_MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const FA_WEEK = ["ش", "ی", "د", "س", "چ", "پ", "ج"]; // Saturday-first
const EN_WEEK = ["S", "M", "T", "W", "T", "F", "S"]; // Sunday-first

interface Month { y: number; m: number } // calendar-native year/month (Jalali for fa, Gregorian for en)
const pad = (n: number) => String(n).padStart(2, "0");

function monthOfISO(iso: string, locale: Locale): Month {
  if (locale === "fa") { const j = toJalaali(toDate(iso).getUTCFullYear(), toDate(iso).getUTCMonth() + 1, toDate(iso).getUTCDate()); return { y: j.jy, m: j.jm }; }
  const d = toDate(iso); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 };
}
function shift(mo: Month, by: number): Month {
  const idx = mo.y * 12 + (mo.m - 1) + by;
  return { y: Math.floor(idx / 12), m: (idx % 12) + 1 };
}
/** cells for one month: nulls are leading blanks */
function cells(mo: Month, locale: Locale): (string | null)[] {
  if (locale === "fa") {
    const g = toGregorian(mo.y, mo.m, 1);
    const first = new Date(Date.UTC(g.gy, g.gm - 1, g.gd));
    const lead = (first.getUTCDay() + 1) % 7; // Saturday = 0
    const len = jalaaliMonthLength(mo.y, mo.m);
    const out: (string | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= len; d++) { const x = toGregorian(mo.y, mo.m, d); out.push(`${x.gy}-${pad(x.gm)}-${pad(x.gd)}`); }
    return out;
  }
  const first = new Date(Date.UTC(mo.y, mo.m - 1, 1));
  const len = new Date(Date.UTC(mo.y, mo.m, 0)).getUTCDate();
  const out: (string | null)[] = Array(first.getUTCDay()).fill(null);
  for (let d = 1; d <= len; d++) out.push(`${mo.y}-${pad(mo.m)}-${pad(d)}`);
  return out;
}
function dayNumber(iso: string, locale: Locale) {
  if (locale === "fa") { const d = toDate(iso); return toJalaali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()).jd; }
  return toDate(iso).getUTCDate();
}
function monthTitle(mo: Month, locale: Locale) {
  return locale === "fa" ? `${FA_MONTHS[mo.m - 1]} ${digits(mo.y, "fa")}` : new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(mo.y, mo.m - 1, 1)));
}

export default function DateRangePicker({
  value, onChange, locale, unavailable, minNights = 1, hint, labels, months,
}: {
  value: Range;
  onChange: (r: Range) => void;
  locale: Locale;
  /** unavailable NIGHTS (a night is unavailable if you can't sleep there) */
  unavailable?: Set<string> | string[];
  minNights?: number;
  hint?: string;
  labels: { prev: string; next: string; today: string; unavailable?: string };
  months?: 1 | 2;
}) {
  const today = todayISO();
  const unav = useMemo(() => (unavailable instanceof Set ? unavailable : new Set(unavailable ?? [])), [unavailable]);
  const [cursor, setCursor] = useState<Month>(() => monthOfISO(value.start ?? today, locale));
  const [hover, setHover] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef<string | null>(null);
  const [focusIso, setFocusIso] = useState<string>(value.start ?? today);
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const f = () => setWide(mq.matches);
    f(); mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  const count = months ?? (wide ? 2 : 1);
  const selectingEnd = !!value.start && !value.end;

  // first unavailable night on/after start: check-out cannot go beyond it
  const limit = useMemo(() => {
    if (!value.start) return null;
    let d = value.start; for (let i = 0; i < 400; i++) { if (unav.has(d)) return d; d = addDays(d, 1); }
    return null;
  }, [value.start, unav]);

  useEffect(() => {
    // keep exactly one tab stop in the grid even when the remembered day isn't on screen
    const r = root.current;
    if (r && !r.querySelector('[data-iso][tabindex="0"]')) r.querySelector('[data-iso]:not([disabled])')?.setAttribute("tabindex", "0");
    if (!pending.current) return;
    const el = root.current?.querySelector<HTMLButtonElement>(`[data-iso="${pending.current}"]`);
    if (el && !el.disabled) { el.focus(); pending.current = null; }
  });

  function disabled(iso: string) {
    if (iso < today) return true;
    if (selectingEnd) {
      if (iso <= value.start!) return unav.has(iso); // becomes the new check-in
      if (limit && iso > limit) return true;
      return diffNights(value.start!, iso) < minNights;
    }
    return unav.has(iso);
  }
  function pick(iso: string) {
    if (disabled(iso)) return;
    if (selectingEnd && iso > value.start!) onChange({ start: value.start, end: iso });
    else onChange({ start: iso, end: null });
  }
  const rangeEnd = value.end ?? (selectingEnd && hover && hover > value.start! && !disabled(hover) ? hover : null);
  const week = locale === "fa" ? FA_WEEK : EN_WEEK;
  function onKey(e: React.KeyboardEvent) {
    const cur = (e.target as HTMLElement).closest<HTMLElement>("[data-iso]")?.dataset.iso;
    if (!cur) return;
    const rtl = locale === "fa";
    const step = e.key === "ArrowRight" ? (rtl ? -1 : 1) : e.key === "ArrowLeft" ? (rtl ? 1 : -1) : e.key === "ArrowDown" ? 7 : e.key === "ArrowUp" ? -7 : 0;
    if (!step) return;
    e.preventDefault();
    let target = cur;
    for (let i = 0; i < 60; i++) { // skip disabled days in the same direction
      target = addDays(target, step);
      if (!disabled(target)) break;
    }
    if (disabled(target)) return;
    const el = root.current?.querySelector<HTMLButtonElement>(`[data-iso="${target}"]`);
    if (el) el.focus();
    else { pending.current = target; setCursor(monthOfISO(target, locale)); }
  }
  const dirIsRtl = locale === "fa";
  const Prev = dirIsRtl ? ChevronRight : ChevronLeft;
  const Next = dirIsRtl ? ChevronLeft : ChevronRight;

  return (
    <div ref={root} className="w-full" dir={dirIsRtl ? "rtl" : "ltr"} onKeyDown={onKey}>
      <div className={`grid gap-8 ${count === 2 ? "md:grid-cols-2" : ""}`}>
        {Array.from({ length: count }).map((_, k) => {
          const mo = shift(cursor, k);
          return (
            <div key={`${mo.y}-${mo.m}`} className="min-w-[260px]">
              <div className="mb-3 flex items-center justify-between">
                {k === 0 ? (
                  <button type="button" aria-label={labels.prev} onClick={() => setCursor(shift(cursor, -1))} disabled={`${mo.y}-${pad(mo.m)}` <= `${monthOfISO(today, locale).y}-${pad(monthOfISO(today, locale).m)}`} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-30"><Prev size={16} /></button>
                ) : <span className="h-9 w-9" />}
                <div className="text-[15px] font-semibold">{monthTitle(mo, locale)}</div>
                {k === count - 1 ? (
                  <button type="button" aria-label={labels.next} onClick={() => setCursor(shift(cursor, 1))} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-surface-alt"><Next size={16} /></button>
                ) : <span className="h-9 w-9" />}
              </div>
              <div className="grid grid-cols-7 text-center text-[11px] text-muted">{week.map((w, i) => <div key={i} className="py-1">{w}</div>)}</div>
              <div className="grid grid-cols-7">
                {cells(mo, locale).map((iso, i) => {
                  if (!iso) return <div key={i} />;
                  const dis = disabled(iso);
                  const isStart = iso === value.start, isEnd = iso === value.end;
                  const inRange = !!value.start && !!rangeEnd && iso > value.start && iso < rangeEnd;
                  const edge = isStart || isEnd || (rangeEnd === iso);
                  const bg = isStart || isEnd ? "bg-ink text-white" : inRange || edge ? "bg-primary-soft" : "";
                  return (
                    <div key={iso} className={`relative flex h-12 items-center justify-center ${inRange ? "bg-primary-soft" : ""} ${isStart && rangeEnd ? (dirIsRtl ? "bg-gradient-to-l" : "bg-gradient-to-r") + " from-transparent from-50% to-primary-soft to-50%" : ""} ${(isEnd || rangeEnd === iso) && value.start ? (dirIsRtl ? "bg-gradient-to-r" : "bg-gradient-to-l") + " from-transparent from-50% to-primary-soft to-50%" : ""}`}>
                      <button
                        type="button"
                        disabled={dis}
                        onClick={() => pick(iso)}
                        onMouseEnter={() => setHover(iso)}
                        data-iso={iso}
                        tabIndex={iso === focusIso && !dis ? 0 : -1}
                        onFocus={() => setFocusIso(iso)}
                        aria-label={`${formatDate(iso, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}${dis && unav.has(iso) && iso >= today && labels.unavailable ? ", " + labels.unavailable : ""}`}
                        aria-pressed={isStart || isEnd}
                        aria-current={iso === today ? "date" : undefined}
                        className={`h-11 w-11 rounded-full text-[14px] transition-colors ${bg} ${!bg && !dis ? "hover:bg-line" : ""} ${dis ? "cursor-not-allowed text-muted/50 " + (unav.has(iso) && iso >= today ? "line-through" : "") : ""} ${iso === today && !bg ? "ring-1 ring-ink" : ""}`}
                      >
                        {digits(dayNumber(iso, locale), locale)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-muted">{hint}</span>
        <button type="button" className="underline decoration-line underline-offset-4" onClick={() => setCursor(monthOfISO(today, locale))}>{labels.today}</button>
      </div>
    </div>
  );
}

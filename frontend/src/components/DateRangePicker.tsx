import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toGregorian, toJalaali, jalaaliMonthLength } from "jalaali-js";
import { addDays, diffNights, formatFa, todayISO, toDate } from "../lib/dates";
import { faNum } from "../lib/format";

export interface Range { start: string | null; end: string | null }

const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const WEEK = ["ش", "ی", "د", "س", "چ", "پ", "ج"]; // Saturday first
interface Month { y: number; m: number }
const pad = (n: number) => String(n).padStart(2, "0");

function monthOfISO(iso: string): Month {
  const d = toDate(iso);
  const j = toJalaali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  return { y: j.jy, m: j.jm };
}
function shift(mo: Month, by: number): Month {
  const idx = mo.y * 12 + (mo.m - 1) + by;
  return { y: Math.floor(idx / 12), m: (idx % 12) + 1 };
}
function cells(mo: Month): (string | null)[] {
  const g = toGregorian(mo.y, mo.m, 1);
  const first = new Date(Date.UTC(g.gy, g.gm - 1, g.gd));
  const lead = (first.getUTCDay() + 1) % 7; // Saturday = 0
  const out: (string | null)[] = Array(lead).fill(null);
  for (let d = 1, len = jalaaliMonthLength(mo.y, mo.m); d <= len; d++) {
    const x = toGregorian(mo.y, mo.m, d);
    out.push(`${x.gy}-${pad(x.gm)}-${pad(x.gd)}`);
  }
  return out;
}
function dayNumber(iso: string) {
  const d = toDate(iso);
  return toJalaali(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()).jd;
}

/**
 * Jalali range picker. Keyboard: arrows move by day / week, Enter selects.
 * `unavailable` = nights that cannot be slept in (blocked / booked); check-out cannot go beyond the first one.
 */
export default function DateRangePicker({ value, onChange, unavailable, minNights = 1, months }: {
  value: Range; onChange: (r: Range) => void; unavailable?: Set<string> | string[]; minNights?: number; months?: 1 | 2;
}) {
  const today = todayISO();
  const unav = useMemo(() => (unavailable instanceof Set ? unavailable : new Set(unavailable ?? [])), [unavailable]);
  const [cursor, setCursor] = useState<Month>(() => monthOfISO(value.start ?? today));
  const [hover, setHover] = useState<string | null>(null);
  const [focusIso, setFocusIso] = useState<string>(value.start ?? today);
  const [wide, setWide] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const pending = useRef<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const f = () => setWide(mq.matches);
    f(); mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);
  const count = months ?? (wide ? 2 : 1);
  const selectingEnd = !!value.start && !value.end;

  const limit = useMemo(() => {
    if (!value.start) return null;
    let d = value.start;
    for (let i = 0; i < 400; i++) { if (unav.has(d)) return d; d = addDays(d, 1); }
    return null;
  }, [value.start, unav]);

  useEffect(() => {
    const r = root.current;
    if (r && !r.querySelector('[data-iso][tabindex="0"]')) r.querySelector("[data-iso]:not([disabled])")?.setAttribute("tabindex", "0");
    if (!pending.current) return;
    const el = root.current?.querySelector<HTMLButtonElement>(`[data-iso="${pending.current}"]`);
    if (el && !el.disabled) { el.focus(); pending.current = null; }
  });

  function disabled(iso: string) {
    if (iso < today) return true;
    if (selectingEnd) {
      if (iso <= value.start!) return unav.has(iso);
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

  function onKey(e: React.KeyboardEvent) {
    const cur = (e.target as HTMLElement).closest<HTMLElement>("[data-iso]")?.dataset.iso;
    if (!cur) return;
    // RTL: ArrowRight goes to the previous day
    const step = e.key === "ArrowRight" ? -1 : e.key === "ArrowLeft" ? 1 : e.key === "ArrowDown" ? 7 : e.key === "ArrowUp" ? -7 : 0;
    if (!step) return;
    e.preventDefault();
    let target = cur;
    for (let i = 0; i < 60; i++) { target = addDays(target, step); if (!disabled(target)) break; }
    if (disabled(target)) return;
    const el = root.current?.querySelector<HTMLButtonElement>(`[data-iso="${target}"]`);
    if (el) el.focus();
    else { pending.current = target; setCursor(monthOfISO(target)); }
  }

  const nowMonth = monthOfISO(today);
  const nights = value.start && value.end ? diffNights(value.start, value.end) : 0;
  const hint = !value.start ? "تاریخ ورود را انتخاب کنید" : !value.end ? "حالا تاریخ خروج را انتخاب کنید" : `${faNum(nights)} شب · ${formatFa(value.start)} تا ${formatFa(value.end)}`;

  return (
    <div ref={root} dir="rtl" className="w-full" onKeyDown={onKey}>
      <div className={`grid gap-10 ${count === 2 ? "md:grid-cols-2" : ""}`}>
        {Array.from({ length: count }).map((_, k) => {
          const mo = shift(cursor, k);
          const canGoBack = `${mo.y}-${pad(mo.m)}` > `${nowMonth.y}-${pad(nowMonth.m)}`;
          return (
            <div key={`${mo.y}-${mo.m}`} className="min-w-[260px]">
              <div className="mb-4 flex items-center justify-between">
                {k === 0 ? (
                  <button type="button" aria-label="ماه قبل" onClick={() => setCursor(shift(cursor, -1))} disabled={!canGoBack}
                    className="grid size-10 place-items-center rounded-full border border-line transition hover:bg-surface-alt disabled:opacity-30"><ChevronRight size={17} /></button>
                ) : <span className="size-10" />}
                <div className="text-[15px] font-semibold">{MONTHS[mo.m - 1]} {faNum(mo.y).replace(/٬/g, "")}</div>
                {k === count - 1 ? (
                  <button type="button" aria-label="ماه بعد" onClick={() => setCursor(shift(cursor, 1))}
                    className="grid size-10 place-items-center rounded-full border border-line transition hover:bg-surface-alt"><ChevronLeft size={17} /></button>
                ) : <span className="size-10" />}
              </div>
              <div className="grid grid-cols-7 text-center text-[11px] text-muted">{WEEK.map((w, i) => <div key={i} className="py-1.5">{w}</div>)}</div>
              <div className="grid grid-cols-7">
                {cells(mo).map((iso, i) => {
                  if (!iso) return <div key={i} />;
                  const dis = disabled(iso);
                  const isStart = iso === value.start, isEnd = iso === value.end;
                  const inRange = !!value.start && !!rangeEnd && iso > value.start && iso < rangeEnd;
                  const solid = isStart || isEnd;
                  const band = inRange ? "bg-primary-soft"
                    : isStart && rangeEnd ? "bg-gradient-to-l from-transparent from-50% to-primary-soft to-50%"
                    : (isEnd || rangeEnd === iso) && value.start ? "bg-gradient-to-r from-transparent from-50% to-primary-soft to-50%" : "";
                  return (
                    <div key={iso} className={`relative flex h-12 items-center justify-center ${band}`}>
                      <button type="button" disabled={dis} data-iso={iso}
                        onClick={() => pick(iso)} onMouseEnter={() => setHover(iso)}
                        tabIndex={iso === focusIso && !dis ? 0 : -1} onFocus={() => setFocusIso(iso)}
                        aria-label={`${formatFa(iso, { weekday: "long", year: "numeric" })}${dis && unav.has(iso) && iso >= today ? "، پر" : ""}`}
                        aria-pressed={solid} aria-current={iso === today ? "date" : undefined}
                        className={`size-11 rounded-full text-[14px] transition-colors ${solid ? "bg-ink text-white" : rangeEnd === iso ? "bg-primary" : !dis ? "hover:bg-primary" : ""}
                          ${dis ? "cursor-not-allowed text-muted/45" : ""} ${dis && unav.has(iso) && iso >= today ? "line-through" : ""}
                          ${iso === today && !solid ? "ring-1 ring-ink" : ""}`}>
                        {faNum(dayNumber(iso))}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        <span className="text-muted" aria-live="polite">{hint}</span>
        <button type="button" className="font-medium underline decoration-line underline-offset-4 hover:decoration-ink" onClick={() => setCursor(nowMonth)}>برو به امروز</button>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, MapPin, Minus, Plus, Search, Users, History, Building } from "lucide-react";
import { useApp } from "./Providers";
import DateRangePicker, { type Range } from "./DateRangePicker";
import { formatDate, diffNights } from "@/lib/dates";
import { href, qs } from "@/lib/util";
import { fmtNum } from "@/i18n";

export interface SearchInitial { city?: string; q?: string; destLabel?: string; checkIn?: string; checkOut?: string; guests?: number }
interface Dest { slug?: string; q?: string; label: string }
interface Suggest { cities: { slug: string; name_fa: string; name_en: string; province_fa: string; province_en: string; count: number }[]; stays: { id: number; title_fa: string; title_en: string; city_fa: string; city_en: string }[] }
type Panel = "dest" | "dates" | "guests" | null;

const RECENT_KEY = "amv_recent_searches";
function readRecent(): Dest[] { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; } }
function saveRecent(d: Dest) {
  try { const list = [d, ...readRecent().filter((x) => x.label !== d.label)].slice(0, 4); localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* storage unavailable */ }
}

export default function SearchBar({ initial, onSubmitted, className = "" }: { initial?: SearchInitial; onSubmitted?: () => void; className?: string }) {
  const { locale, t } = useApp();
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [dest, setDest] = useState<Dest>(initial?.city || initial?.q ? { slug: initial.city, q: initial.q, label: initial.destLabel ?? initial.q ?? "" } : { label: "" });
  const [text, setText] = useState(dest.label);
  const [range, setRange] = useState<Range>({ start: initial?.checkIn ?? null, end: initial?.checkOut ?? null });
  const [guests, setGuests] = useState(initial?.guests ?? 2);
  const [suggest, setSuggest] = useState<Suggest>({ cities: [], stays: [] });
  const [recent, setRecent] = useState<Dest[]>([]);

  useEffect(() => { setRecent(readRecent()); }, []);
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (root.current && !root.current.contains(e.target as Node)) setPanel(null); };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    document.addEventListener("mousedown", onDown); document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);
  useEffect(() => {
    if (panel !== "dest") return;
    const h = setTimeout(async () => {
      try { const r = await fetch(`/api/suggest?q=${encodeURIComponent(text.trim())}`); setSuggest(await r.json()); } catch { /* offline */ }
    }, 150);
    return () => clearTimeout(h);
  }, [text, panel]);

  const cityName = (c: { name_fa: string; name_en: string }) => (locale === "fa" ? c.name_fa : c.name_en);
  const prov = (c: { province_fa: string; province_en: string }) => (locale === "fa" ? c.province_fa : c.province_en);

  const submit = useCallback(() => {
    const d = dest.slug || dest.q ? dest : text.trim() ? { q: text.trim(), label: text.trim() } : null;
    if (d) saveRecent({ ...d, label: d.label });
    router.push(href(locale, "/search" + qs({ city: d?.slug, q: d?.slug ? undefined : d?.q, checkIn: range.start && range.end ? range.start : undefined, checkOut: range.start && range.end ? range.end : undefined, guests })));
    setPanel(null);
    onSubmitted?.();
  }, [dest, text, range, guests, router, locale, onSubmitted]);

  const dateLabel = (iso: string | null, ph: string) => (iso ? formatDate(iso, locale, { day: "numeric", month: "short" }) : ph);
  const field = "relative flex-1 min-w-0 cursor-pointer rounded-[28px] px-5 py-3 text-start transition-colors hover:bg-surface-alt focus-visible:bg-surface-alt md:rounded-full";
  const active = (p: Panel) => (panel === p ? "bg-surface-alt" : "");
  const nights = range.start && range.end ? diffNights(range.start, range.end) : 0;

  return (
    <div ref={root} className={`relative w-full ${className}`}>
      <div className="flex flex-col gap-1 rounded-[32px] bg-surface p-2 shadow-float md:flex-row md:items-center md:rounded-full" role="search">
        {/* destination */}
        <div className={`${field} ${active("dest")} md:flex-[1.4]`} onClick={() => setPanel("dest")}>
          <label className="flex items-center gap-2 text-[11px] text-muted" htmlFor="sb-dest"><MapPin size={12} />{t.search.destination}</label>
          <input id="sb-dest" autoComplete="off" value={text} placeholder={t.search.destinationPlaceholder}
            onFocus={() => setPanel("dest")}
            onChange={(e) => { setText(e.target.value); setDest({ q: e.target.value, label: e.target.value }); setPanel("dest"); }}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="mt-0.5 w-full bg-transparent text-[14px] font-medium outline-none placeholder:font-normal placeholder:text-ink-soft/70" />
        </div>
        <span className="mx-0 hidden h-8 w-px bg-line md:block" />
        {/* dates */}
        <button type="button" className={`${field} ${active("dates")}`} onClick={() => setPanel("dates")} aria-haspopup="dialog" aria-expanded={panel === "dates"}>
          <span className="flex items-center gap-2 text-[11px] text-muted"><CalendarDays size={12} />{t.search.checkIn}</span>
          <span className={`mt-0.5 block text-[14px] ${range.start ? "font-medium" : "text-ink-soft/70"}`}>{dateLabel(range.start, t.search.selectDates)}</span>
        </button>
        <span className="hidden h-8 w-px bg-line md:block" />
        <button type="button" className={`${field} ${active("dates")}`} onClick={() => setPanel("dates")}>
          <span className="flex items-center gap-2 text-[11px] text-muted"><CalendarDays size={12} />{t.search.checkOut}</span>
          <span className={`mt-0.5 block text-[14px] ${range.end ? "font-medium" : "text-ink-soft/70"}`}>{dateLabel(range.end, t.search.selectDates)}</span>
        </button>
        <span className="hidden h-8 w-px bg-line md:block" />
        {/* guests */}
        <button type="button" className={`${field} ${active("guests")}`} onClick={() => setPanel("guests")} aria-haspopup="dialog" aria-expanded={panel === "guests"}>
          <span className="flex items-center gap-2 text-[11px] text-muted"><Users size={12} />{t.search.guests}</span>
          <span className="mt-0.5 block text-[14px] font-medium">{t.search.guestsValue(guests)}</span>
        </button>
        <button type="button" onClick={submit} aria-label={t.search.button} className="mt-1 flex h-14 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[14px] font-medium transition-colors hover:bg-primary-hover md:mt-0 md:h-14 md:w-14 md:shrink-0 md:p-0">
          <Search size={20} /><span className="md:hidden">{t.search.button}</span>
        </button>
      </div>

      {panel === "dest" && (
        <div className="pop absolute start-0 top-full z-50 mt-3 w-full overflow-hidden rounded-xl2 border border-line bg-surface p-3 shadow-float md:w-[380px]">
          {!text.trim() && recent.length > 0 && (
            <div className="mb-2">
              <div className="px-3 py-2 text-xs text-muted">{t.search.recent}</div>
              {recent.map((r, i) => (
                <button key={i} className="flex w-full items-center gap-3 rounded-md2 px-3 py-2.5 text-start text-sm hover:bg-surface-alt" onClick={() => { setDest(r); setText(r.label); setPanel("dates"); }}>
                  <History size={16} className="text-muted" />{r.label}
                </button>
              ))}
            </div>
          )}
          <div className="px-3 py-2 text-xs text-muted">{text.trim() ? t.search.cities : t.search.popular}</div>
          {suggest.cities.map((c) => (
            <button key={c.slug} className="flex w-full items-center gap-3 rounded-md2 px-3 py-2.5 text-start hover:bg-surface-alt" onClick={() => { setDest({ slug: c.slug, label: cityName(c) }); setText(cityName(c)); setPanel("dates"); }}>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-surface-alt"><MapPin size={16} /></span>
              <span><span className="block text-sm font-medium">{cityName(c)}</span><span className="block text-xs text-muted">{prov(c)} · {fmtNum(c.count, locale)} {t.search.stays}</span></span>
            </button>
          ))}
          {suggest.stays.length > 0 && <div className="px-3 pb-1 pt-3 text-xs text-muted">{t.search.stays}</div>}
          {suggest.stays.map((s) => (
            <a key={s.id} href={href(locale, `/stay/${s.id}`)} className="flex items-center gap-3 rounded-md2 px-3 py-2.5 text-sm hover:bg-surface-alt">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-surface-alt"><Building size={16} /></span>
              <span className="line-clamp-1">{locale === "fa" ? s.title_fa : s.title_en}</span>
            </a>
          ))}
          {suggest.cities.length === 0 && suggest.stays.length === 0 && <div className="px-3 py-4 text-sm text-muted">{t.search.noSuggest}</div>}
        </div>
      )}

      {panel === "dates" && (
        <div className="pop absolute start-0 end-0 top-full z-50 mx-auto mt-3 w-full rounded-xl2 border border-line bg-surface p-5 shadow-float md:w-[min(720px,100%)] md:p-7" role="dialog" aria-label={t.search.selectDates}>
          <DateRangePicker
            value={range} locale={locale} labels={{ prev: t.calendar.prev, next: t.calendar.next, today: t.calendar.today, unavailable: t.calendar.unavailable }}
            hint={range.start && !range.end ? t.calendar.selectCheckOut : range.start && range.end ? t.search.nightsCount(nights) : t.calendar.selectCheckIn}
            onChange={(r) => { setRange(r); if (r.start && r.end) setPanel("guests"); }}
          />
          <div className="mt-4 flex justify-end gap-2">
            {(range.start || range.end) && <button className="btn-outline !py-2.5" onClick={() => setRange({ start: null, end: null })}>{t.search.clear}</button>}
            <button className="btn-dark !py-2.5" onClick={() => setPanel(null)}>{t.search.done}</button>
          </div>
        </div>
      )}

      {panel === "guests" && (
        <div className="pop absolute end-0 top-full z-50 mt-3 w-full rounded-xl2 border border-line bg-surface p-5 shadow-float md:w-[300px]" role="dialog" aria-label={t.search.guests}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{t.search.guests}</span>
            <div className="flex items-center gap-3">
              <button aria-label="-" className="grid h-11 w-11 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-30" disabled={guests <= 1} onClick={() => setGuests(guests - 1)}><Minus size={16} /></button>
              <span className="w-8 text-center text-[15px] font-semibold">{fmtNum(guests, locale)}</span>
              <button aria-label="+" className="grid h-11 w-11 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-30" disabled={guests >= 30} onClick={() => setGuests(guests + 1)}><Plus size={16} /></button>
            </div>
          </div>
          <button className="btn-dark mt-4 w-full !py-2.5" onClick={submit}>{t.search.button}</button>
        </div>
      )}
    </div>
  );
}

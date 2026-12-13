import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CalendarDays, Check, Home, MapPin, Minus, Plus, Search, Tag, Users, X } from "lucide-react";
import DateRangePicker, { type Range } from "./DateRangePicker";
import { diffNights, formatFa } from "../lib/dates";
import { setDocked } from "../lib/searchDock";
import { asciiDigits, faNum } from "../lib/format";
import { sectionOf, type City, type PropertyType, type Section } from "../lib/types";

type Panel = "dest" | "dates" | "guests" | "type" | "budget" | null;
const RECENT_KEY = "amv_recent_searches";
function readRecent(): string[] { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; } }
function saveRecent(label: string) { try { localStorage.setItem(RECENT_KEY, JSON.stringify([label, ...readRecent().filter((x) => x !== label)].slice(0, 4))); } catch { /* storage unavailable */ } }

// desktop: anchored popover. mobile (<768px): bottom sheet over a scrim, so it never runs off-screen.
const POP = "absolute z-50 rounded-xl2 border border-line bg-surface p-4 shadow-float max-md:!fixed max-md:!inset-x-2 max-md:!bottom-2 max-md:!top-auto max-md:!mb-0 max-md:!mt-0 max-md:!max-h-[85vh] max-md:!w-auto max-md:overflow-auto";

/**
 * Terra pill search bar. Short-stay: destination · check-in · check-out · guests.
 * Rent / sale: destination · property type · budget.  Produces the same URLSearchParams the catalog pages read.
 */
export default function SearchBar({ section, cities, types, initial, onSubmit, className = "", dropUp = false, dock = false }: {
  section: Section; cities: City[]; types: PropertyType[]; initial?: URLSearchParams; onSubmit: (p: URLSearchParams) => void; className?: string;
  /** open popovers above the bar (use when the bar sits at the bottom of a hero) */
  dropUp?: boolean;
  /** hero bar: when it scrolls out of view the navbar shows a compact search pill, which re-opens this bar */
  dock?: boolean;
}) {
  const POPC = `${POP} ${dropUp ? "bottom-full mb-3" : "top-full mt-3"}`;
  const cfg = sectionOf(section);
  const root = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [city, setCity] = useState(initial?.get("city") || "");
  const [text, setText] = useState(initial?.get("search") || "");
  const [type, setType] = useState(initial?.get("property_type") || "");
  const [minPrice, setMinPrice] = useState(initial?.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(initial?.get("max_price") || "");
  const [range, setRange] = useState<Range>({ start: initial?.get("check_in") || null, end: initial?.get("check_out") || null });
  const [guests, setGuests] = useState(Number(initial?.get("guests")) || 2);
  const [recent, setRecent] = useState<string[]>([]);
  const cityName = cities.find((c) => c.slug === city)?.name;
  const [query, setQuery] = useState(cityName || initial?.get("search") || "");

  useEffect(() => { setRecent(readRecent()); }, []);
  useEffect(() => {
    if (!dock || !root.current || typeof IntersectionObserver === "undefined") return;
    const el = root.current;
    const io = new IntersectionObserver(([e]) => setDocked(!e.isIntersecting && e.boundingClientRect.bottom < 90), { rootMargin: "-80px 0px 0px 0px" });
    io.observe(el);
    const open = () => window.setTimeout(() => { setPanel("dest"); el.querySelector<HTMLInputElement>("#sb-dest")?.focus({ preventScroll: true }); }, 450);
    window.addEventListener("amv:open-search", open);
    return () => { io.disconnect(); window.removeEventListener("amv:open-search", open); setDocked(false); };
  }, [dock]);
  useEffect(() => { if (cityName) setQuery(cityName); }, [cityName]);
  useEffect(() => {
    const down = (e: MouseEvent) => { if (root.current && !root.current.contains(e.target as Node)) setPanel(null); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, []);

  const matches = useMemo(() => { const q = query.trim(); return q && q !== cityName ? cities.filter((c) => c.name.includes(q)) : cities; }, [cities, query, cityName]);
  const typeName = types.find((t) => t.slug === type)?.name;
  const nights = range.start && range.end ? diffNights(range.start, range.end) : 0;

  function submit() {
    const p = new URLSearchParams();
    if (city) p.set("city", city); else if (query.trim()) p.set("search", query.trim());
    if (city && cityName) saveRecent(cityName);
    if (type) p.set("property_type", type);
    if (section === "short_stay") {
      if (range.start && range.end) { p.set("check_in", range.start); p.set("check_out", range.end); }
      p.set("guests", String(guests));
    } else {
      if (minPrice) p.set("min_price", asciiDigits(minPrice).replace(/\D/g, ""));
      if (maxPrice) p.set("max_price", asciiDigits(maxPrice).replace(/\D/g, ""));
    }
    setPanel(null);
    onSubmit(p);
  }

  const field = (p: Panel) => `relative flex min-w-0 flex-1 cursor-pointer flex-col items-start rounded-[24px] px-5 py-3 text-start transition-colors hover:bg-surface-alt focus-visible:bg-surface-alt md:rounded-full ${panel === p ? "bg-surface-alt" : ""}`;
  const label = (icon: ReactNode, t: string) => <span className="flex items-center gap-1.5 text-[11px] text-muted">{icon}{t}</span>;
  const sep = <span className="hidden h-8 w-px bg-line md:block" aria-hidden />;
  const val = (v: string | undefined, ph: string) => <span className={`mt-0.5 block w-full truncate text-[14px] ${v ? "font-medium" : "text-ink-soft/70"}`}>{v || ph}</span>;

  return (
    <div ref={root} className={`relative w-full ${className}`}>
      {panel && <div className="fixed inset-0 z-40 bg-black/45 md:hidden" aria-hidden onClick={() => setPanel(null)} />}
      <div role="search" className="flex flex-col gap-1 rounded-[32px] bg-surface p-2 shadow-float md:flex-row md:items-center md:rounded-full">
        <div className={`${field("dest")} md:flex-[1.3]`} onClick={() => setPanel("dest")}>
          <label htmlFor="sb-dest" className="flex items-center gap-1.5 text-[11px] text-muted"><MapPin size={12} />مقصد</label>
          <input id="sb-dest" autoComplete="off" value={query} placeholder="شهر یا منطقه را جست‌وجو کنید"
            onFocus={() => setPanel("dest")}
            onChange={(e) => { setQuery(e.target.value); setCity(""); setPanel("dest"); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } }}
            className="mt-0.5 w-full bg-transparent text-[14px] font-medium outline-none placeholder:font-normal placeholder:text-ink-soft/70" />
        </div>
        {sep}
        {section === "short_stay" ? <>
          <button type="button" className={field("dates")} onClick={() => setPanel("dates")} aria-haspopup="dialog" aria-expanded={panel === "dates"}>
            {label(<CalendarDays size={12} />, "تاریخ ورود")}{val(range.start ? formatFa(range.start) : undefined, "انتخاب تاریخ")}
          </button>
          {sep}
          <button type="button" className={field("dates")} onClick={() => setPanel("dates")} aria-haspopup="dialog" aria-expanded={panel === "dates"}>
            {label(<CalendarDays size={12} />, "تاریخ خروج")}{val(range.end ? formatFa(range.end) : undefined, "انتخاب تاریخ")}
          </button>
          {sep}
          <button type="button" className={field("guests")} onClick={() => setPanel("guests")} aria-haspopup="dialog" aria-expanded={panel === "guests"}>
            {label(<Users size={12} />, "تعداد نفرات")}{val(`${faNum(guests)} نفر`, "")}
          </button>
        </> : <>
          <button type="button" className={field("type")} onClick={() => setPanel("type")} aria-haspopup="listbox" aria-expanded={panel === "type"}>
            {label(<Home size={12} />, "نوع ملک")}{val(typeName, "همه انواع")}
          </button>
          {sep}
          <button type="button" className={field("budget")} onClick={() => setPanel("budget")} aria-haspopup="dialog" aria-expanded={panel === "budget"}>
            {label(<Tag size={12} />, cfg.priceLabel)}{val(minPrice || maxPrice ? `${minPrice ? "از " + faNum(asciiDigits(minPrice)) : ""} ${maxPrice ? "تا " + faNum(asciiDigits(maxPrice)) : ""}`.trim() : undefined, "بدون محدودیت")}
          </button>
        </>}
        <button type="button" onClick={submit} aria-label="جست‌وجو"
          className="mt-1 flex h-14 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[14px] font-semibold transition-colors hover:bg-primary-hover md:mt-0 md:w-14 md:shrink-0 md:bg-ink md:p-0 md:text-white md:hover:bg-ink-soft">
          <Search size={20} /><span className="md:hidden">جست‌وجو</span>
        </button>
      </div>

      {panel === "dest" && (
        <div className={`${POPC} start-0 w-full max-h-[360px] overflow-auto md:w-[380px]`} role="listbox" aria-label="مقصدها">
          {!query.trim() && recent.length > 0 && <>
            <div className="px-3 py-2 text-xs text-muted">جست‌وجوهای اخیر</div>
            {recent.map((r) => { const c = cities.find((x) => x.name === r); return c ? <button key={r} type="button" className="flex w-full items-center gap-3 rounded-md2 px-3 py-2.5 text-start text-sm hover:bg-surface-alt" onClick={() => { setCity(c.slug); setPanel(section === "short_stay" ? "dates" : "type"); }}><MapPin size={15} className="text-muted" />{r}</button> : null; })}
          </>}
          <div className="px-3 py-2 text-xs text-muted">{query.trim() && query !== cityName ? "نتایج" : "مقصدهای محبوب"}</div>
          {matches.map((c) => (
            <button key={c.id} type="button" role="option" aria-selected={c.slug === city} className="flex w-full items-center gap-3 rounded-md2 px-3 py-2.5 text-start hover:bg-surface-alt"
              onClick={() => { setCity(c.slug); setQuery(c.name); setPanel(section === "short_stay" ? "dates" : "type"); }}>
              <span className="grid size-9 place-items-center rounded-full bg-surface-alt"><MapPin size={16} /></span>
              <span className="text-sm font-medium">{c.name}</span>{c.slug === city && <Check size={15} className="ms-auto" />}
            </button>
          ))}
          {matches.length === 0 && <div className="px-3 py-4 text-sm text-muted">مقصدی با این نام فعال نیست. با Enter در عنوان و توضیحات جست‌وجو می‌شود.</div>}
        </div>
      )}

      {panel === "dates" && section === "short_stay" && (
        <div className={`${POPC} inset-x-0 mx-auto w-full p-5 md:w-[min(760px,100%)] md:p-7`} role="dialog" aria-label="انتخاب تاریخ">
          <DateRangePicker value={range} onChange={(r) => { setRange(r); if (r.start && r.end) setPanel("guests"); }} />
          <div className="mt-4 flex items-center justify-end gap-2">
            {(range.start || range.end) && <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-5 text-sm font-medium hover:bg-surface-alt" onClick={() => setRange({ start: null, end: null })}><X size={14} />پاک کردن</button>}
            <button type="button" className="min-h-11 rounded-full bg-ink px-6 text-sm font-medium text-white hover:bg-ink-soft" onClick={() => setPanel(null)}>{nights ? `تأیید · ${faNum(nights)} شب` : "تأیید"}</button>
          </div>
        </div>
      )}

      {panel === "guests" && section === "short_stay" && (
        <div className={`${POPC} end-0 w-full p-5 md:w-[300px]`} role="dialog" aria-label="تعداد نفرات">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">مهمان</span>
            <div className="flex items-center gap-3">
              <button type="button" aria-label="کمتر" disabled={guests <= 1} onClick={() => setGuests(guests - 1)} className="grid size-11 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-30"><Minus size={16} /></button>
              <span className="w-8 text-center text-[15px] font-semibold" aria-live="polite">{faNum(guests)}</span>
              <button type="button" aria-label="بیشتر" disabled={guests >= 30} onClick={() => setGuests(guests + 1)} className="grid size-11 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-30"><Plus size={16} /></button>
            </div>
          </div>
          <button type="button" className="mt-4 min-h-11 w-full rounded-full bg-primary text-sm font-semibold hover:bg-primary-hover" onClick={submit}>جست‌وجو</button>
        </div>
      )}

      {panel === "type" && section !== "short_stay" && (
        <div className={`${POPC} start-0 w-full max-h-[340px] overflow-auto md:w-[300px]`} role="listbox" aria-label="نوع ملک">
          {[{ slug: "", name: "همه انواع" }, ...types].map((t) => (
            <button key={t.slug || "all"} type="button" role="option" aria-selected={type === t.slug} onClick={() => { setType(t.slug); setPanel("budget"); }}
              className="flex w-full items-center justify-between rounded-md2 px-3 py-3 text-start text-sm hover:bg-surface-alt">{t.name}{type === t.slug && <Check size={15} />}</button>
          ))}
        </div>
      )}

      {panel === "budget" && section !== "short_stay" && (
        <div className={`${POPC} end-0 w-full p-5 md:w-[340px]`} role="dialog" aria-label={cfg.priceLabel}>
          <p className="mb-3 text-xs text-muted">{cfg.priceLabel} (تومان)</p>
          <div className="grid grid-cols-2 gap-2">
            {[["حداقل", minPrice, setMinPrice], ["حداکثر", maxPrice, setMaxPrice]].map(([l, v, set]) => (
              <label key={l as string} className="rounded-md2 border border-line px-3 py-2 text-[11px] text-muted focus-within:border-ink">{l as string}
                <input inputMode="numeric" value={v as string} placeholder="بدون محدودیت" onChange={(e) => (set as (s: string) => void)(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} className="mt-0.5 block w-full bg-transparent text-sm font-medium text-ink outline-none" />
              </label>
            ))}
          </div>
          <button type="button" className="mt-4 min-h-11 w-full rounded-full bg-primary text-sm font-semibold hover:bg-primary-hover" onClick={submit}>جست‌وجو</button>
        </div>
      )}
    </div>
  );
}

export function SectionTabs({ value, onChange, dark = false }: { value: Section; onChange: (s: Section) => void; dark?: boolean }) {
  const items: { key: Section; label: string }[] = [{ key: "short_stay", label: "اجاره کوتاه‌مدت" }, { key: "rent", label: "رهن و اجاره" }, { key: "sale", label: "خرید و فروش" }];
  return <div role="tablist" aria-label="نوع جست‌وجو" className={`inline-flex rounded-full p-1 ${dark ? "bg-white/15 backdrop-blur" : "bg-surface-alt"}`}>
    {items.map((it) => <button key={it.key} role="tab" type="button" aria-selected={value === it.key} onClick={() => onChange(it.key)}
      className={`min-h-10 rounded-full px-4 text-[13px] font-medium transition md:px-5 ${value === it.key ? "bg-primary text-ink" : dark ? "text-white hover:bg-white/10" : "text-ink-soft hover:bg-white"}`}>{it.label}</button>)}
  </div>;
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { useApp } from "./Providers";
import { AMENITY_ICON } from "./Icons";
import Modal from "./Modal";
import MoneyInput from "./MoneyInput";
import { fmtNum } from "@/i18n";

const TYPES = ["villa", "cottage", "apartment", "suite", "ecotourism", "complex"] as const;
const AMENITIES = ["pool", "jacuzzi", "hotspring", "barbecue", "fireplace", "sauna", "sea_view", "forest_view", "pets", "wifi", "parking", "kitchen"] as const;
const FILTER_KEYS = ["minPrice", "maxPrice", "type", "rooms", "amenities", "instant", "discount", "fair"];

export function SortSelect() {
  const { t } = useApp();
  const router = useRouter(); const pathname = usePathname(); const sp = useSearchParams();
  const opts = t.filters.sortOptions;
  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      {t.filters.sort}
      <select value={sp.get("sort") ?? "recommended"} className="rounded-full border border-line bg-surface px-4 py-2 text-ink outline-none focus:border-ink"
        onChange={(e) => { const n = new URLSearchParams(sp.toString()); n.set("sort", e.target.value); n.delete("page"); router.push(`${pathname}?${n}`); }}>
        {(Object.keys(opts) as (keyof typeof opts)[]).map((k) => <option key={k} value={k}>{opts[k]}</option>)}
      </select>
    </label>
  );
}

export default function SearchFilters({ fixedParams }: { fixedParams?: Record<string, string> }) {
  const { t, locale } = useApp();
  const router = useRouter(); const pathname = usePathname(); const sp = useSearchParams();
  const [open, setOpen] = useState(false);
  const [moreAm, setMoreAm] = useState(false);
  const init = useMemo(() => ({
    minPrice: sp.get("minPrice") ?? "", maxPrice: sp.get("maxPrice") ?? "",
    type: (sp.get("type") ?? "").split(",").filter(Boolean), rooms: sp.get("rooms") ?? "",
    amenities: (sp.get("amenities") ?? "").split(",").filter(Boolean), instant: sp.get("instant") === "1", discount: sp.get("discount") === "1",
  }), [sp]);
  const [f, setF] = useState(init);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => setF(init), [init]);

  const build = (state: typeof init) => {
    const n = new URLSearchParams(sp.toString());
    FILTER_KEYS.forEach((k) => n.delete(k)); n.delete("page");
    if (fixedParams) Object.entries(fixedParams).forEach(([k, v]) => n.set(k, v));
    if (state.minPrice) n.set("minPrice", state.minPrice); if (state.maxPrice) n.set("maxPrice", state.maxPrice);
    if (state.type.length) n.set("type", state.type.join(",")); if (state.rooms) n.set("rooms", state.rooms);
    if (state.amenities.length) n.set("amenities", state.amenities.join(",")); if (state.instant) n.set("instant", "1"); if (state.discount) n.set("discount", "1");
    if (sp.get("fair") === "1") n.set("fair", "1");
    return n;
  };
  // live result count before applying (smart filter)
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const n = build(f); n.set("pageSize", "1");
      try { const r = await fetch(`/api/listings?${n}`); setCount((await r.json()).total); } catch { setCount(null); }
    }, 250);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f]);

  const toggle = (key: "type" | "amenities", v: string) => setF((s) => ({ ...s, [key]: s[key].includes(v) ? s[key].filter((x) => x !== v) : [...s[key], v] }));
  const apply = () => { router.push(`${pathname}?${build(f)}`); setOpen(false); };
  const reset = () => { const e = { minPrice: "", maxPrice: "", type: [], rooms: "", amenities: [], instant: false, discount: false }; setF(e); router.push(`${pathname}?${build(e)}`); setOpen(false); };
  const activeCount = FILTER_KEYS.filter((k) => sp.get(k)).length;

  const check = (checked: boolean, label: React.ReactNode, onChange: () => void) => (
    <label className="flex cursor-pointer items-center gap-3 py-1.5 text-[14px]">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-[18px] w-[18px] rounded accent-ink" />{label}
    </label>
  );
  const panel = (
    <div className="space-y-7">
      <div>
        <h3 className="mb-3 text-[15px] font-semibold">{t.filters.price}</h3>
        <div className="flex items-center gap-2">
          <MoneyInput placeholder={t.filters.min} value={f.minPrice} onChange={(v) => setF({ ...f, minPrice: v })} className="input !px-4 text-center" aria-label={t.filters.min} />
          <span className="text-muted">–</span>
          <MoneyInput placeholder={t.filters.max} value={f.maxPrice} onChange={(v) => setF({ ...f, maxPrice: v })} className="input !px-4 text-center" aria-label={t.filters.max} />
        </div>
      </div>
      <div><h3 className="mb-2 text-[15px] font-semibold">{t.filters.type}</h3>{TYPES.map((k) => <div key={k}>{check(f.type.includes(k), t.types[k], () => toggle("type", k))}</div>)}</div>
      <div>
        <h3 className="mb-3 text-[15px] font-semibold">{t.filters.bedrooms}</h3>
        <div className="flex flex-wrap gap-2">
          {["", "1", "2", "3", "4"].map((r) => (
            <button key={r} type="button" onClick={() => setF({ ...f, rooms: r })} aria-pressed={f.rooms === r}
              className={`rounded-full border px-4 py-2 text-sm ${f.rooms === r ? "border-ink bg-ink text-white" : "border-line hover:border-ink"}`}>{r ? `${fmtNum(Number(r), locale)}+` : t.filters.anyRooms}</button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-[15px] font-semibold">{t.filters.amenities}</h3>
        {(moreAm ? AMENITIES : AMENITIES.slice(0, 6)).map((a) => { const I = AMENITY_ICON[a]; return <div key={a}>{check(f.amenities.includes(a), <span className="flex items-center gap-2"><I size={16} className="text-muted" />{t.amenities[a]}</span>, () => toggle("amenities", a))}</div>; })}
        <button type="button" className="mt-1 text-sm underline underline-offset-4" aria-expanded={moreAm} onClick={() => setMoreAm(!moreAm)}>{moreAm ? t.ux.showLess : t.ux.showMore}</button>
      </div>
      <div>
        <h3 className="mb-2 text-[15px] font-semibold">{t.filters.bookingType}</h3>
        {check(f.instant, t.filters.instant, () => setF({ ...f, instant: !f.instant }))}
        {check(f.discount, t.filters.discount, () => setF({ ...f, discount: !f.discount }))}
      </div>
    </div>
  );
  const actions = (
    <div className="flex items-center gap-2">
      <button className="btn-outline !px-5 !py-3" onClick={reset} type="button">{t.filters.reset}</button>
      <button className="btn-primary flex-1 !py-3" onClick={apply} type="button">{count === null ? t.filters.apply : t.filters.showResults(count)}</button>
    </div>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn-outline !py-2.5 lg:hidden"><SlidersHorizontal size={16} />{t.filters.title}{activeCount > 0 && <span className="grid h-5 w-5 place-items-center rounded-full bg-ink text-[11px] text-white">{fmtNum(activeCount, locale)}</span>}</button>
      <aside className="hidden lg:block">
        <div className="card-xl sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto p-6">
          <h2 className="mb-5 text-lg font-semibold">{t.filters.title}</h2>{panel}<div className="sticky bottom-0 -mx-6 mt-6 bg-surface px-6 pb-1 pt-3">{actions}</div>
        </div>
      </aside>
      {open && (
        <Modal onClose={() => setOpen(false)} label={t.filters.title} placement="sheet" className="max-w-xl">
          <div className="flex max-h-[90vh] w-full flex-col rounded-t-xl2 bg-surface sm:rounded-xl2">
            <div className="flex items-center justify-between p-5"><h2 className="text-lg font-semibold">{t.filters.title}</h2><button onClick={() => setOpen(false)} aria-label={t.common.close} className="grid h-11 w-11 place-items-center rounded-full border border-line"><X size={18} /></button></div>
            <div className="overflow-y-auto px-5 pb-4">{panel}</div>
            <div className="border-t border-line p-4">{actions}</div>
          </div>
        </Modal>
      )}
    </>
  );
}

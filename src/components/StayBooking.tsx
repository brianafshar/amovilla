"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Minus, Plus, Zap } from "lucide-react";
import { useApp } from "./Providers";
import DateRangePicker, { type Range } from "./DateRangePicker";
import { api, ApiError } from "@/lib/client";
import { formatDate } from "@/lib/dates";
import { href } from "@/lib/util";
import { fmtMoney, fmtNum } from "@/i18n";

interface Unit { id: number; name_fa: string; name_en: string; capacity_std: number; capacity_max: number; base_price: number }
export interface BookingListing {
  id: number; type: string; units: Unit[]; capacity_std: number; capacity_max: number; base_price: number; discount_percent: number;
  min_nights: number; instant_book: boolean; isOwner: boolean;
}
interface QuoteRes {
  ok: boolean; reason?: string; minNights?: number; available: boolean; nights: number; subtotal: number; extraGuests: number; extraGuestsFee: number;
  discountPercent: number; discountAmount: number; serviceFee: number; total: number; avgPerNight: number;
}

export default function StayBooking({ l, initial }: { l: BookingListing; initial: { checkIn?: string; checkOut?: string; guests?: number } }) {
  const { locale, t, user, openLogin } = useApp();
  const router = useRouter();
  const [range, setRange] = useState<Range>({ start: initial.checkIn ?? null, end: initial.checkOut ?? null });
  const [unitId, setUnitId] = useState<number | null>(l.units[0]?.id ?? null);
  const unit = l.units.find((u) => u.id === unitId);
  const capMax = unit?.capacity_max ?? l.capacity_max;
  const [guests, setGuests] = useState(Math.min(initial.guests ?? (unit?.capacity_std ?? l.capacity_std), capMax));
  const [open, setOpen] = useState(false);
  const [unav, setUnav] = useState<string[]>([]);
  const [quote, setQuote] = useState<QuoteRes | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pop = useRef<HTMLDivElement>(null);

  useEffect(() => { setGuests((g) => Math.min(g, capMax)); }, [capMax]);
  useEffect(() => {
    let cancel = false;
    api<{ unavailable: string[] }>(`/api/listings/${l.id}/availability${unitId ? `?unit=${unitId}` : ""}`).then((r) => !cancel && setUnav(r.unavailable)).catch(() => {});
    return () => { cancel = true; };
  }, [l.id, unitId]);
  useEffect(() => {
    if (!range.start || !range.end) { setQuote(null); return; }
    let cancel = false;
    const q = new URLSearchParams({ checkIn: range.start, checkOut: range.end, guests: String(guests) });
    if (unitId) q.set("unit", String(unitId));
    api<QuoteRes>(`/api/listings/${l.id}/quote?${q}`).then((r) => !cancel && setQuote(r)).catch(() => !cancel && setQuote(null));
    return () => { cancel = true; };
  }, [range, guests, unitId, l.id]);
  useEffect(() => {
    const f = (e: MouseEvent) => { if (pop.current && !pop.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", f); return () => document.removeEventListener("mousedown", f);
  }, []);

  const price = unit ? unit.base_price : l.base_price;
  const final = Math.round((price * (100 - l.discount_percent)) / 100);
  const problem = quote && !quote.ok ? (quote.reason === "min_nights" ? t.booking.minNights(quote.minNights ?? 1) : quote.reason === "capacity" ? t.booking.notEnoughGuests : null) : quote && !quote.available ? t.booking.unavailable : null;
  const canReserve = !!quote?.ok && quote.available && !busy && !l.isOwner;

  async function reserve() {
    if (!user) { openLogin(() => void reserve()); return; }
    if (!range.start || !range.end) { setOpen(true); return; }
    setBusy(true); setErr("");
    try {
      const r = await api<{ booking: { code: string } }>("/api/bookings", { method: "POST", json: { listingId: l.id, unitId, checkIn: range.start, checkOut: range.end, guests } });
      router.push(href(locale, `/checkout/${r.booking.code}`));
    } catch (e) {
      setErr(e instanceof ApiError && e.code === "unavailable" ? t.booking.unavailable : t.common.error);
    } finally { setBusy(false); }
  }

  const unavSet = useMemo(() => new Set(unav), [unav]);
  const row = "flex items-center justify-between text-[14px]";

  return (
    <div id="booking" className="card-xl relative p-6 shadow-float lg:sticky lg:top-24">
      <div className="flex items-baseline gap-2">
        {l.discount_percent > 0 && <span className="text-sm text-muted line-through">{fmtMoney(price, locale)}</span>}
        <span className="text-2xl font-semibold">{fmtMoney(final, locale)}</span>
        <span className="text-sm text-muted">{t.units.toman} {t.card.perNight}</span>
      </div>
      {l.instant_book && <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-soft"><Zap size={14} />{t.booking.instantBadge}</p>}

      {l.units.length > 0 && (
        <label className="mt-5 block text-xs text-muted">{t.stay.selectUnit}
          <select value={unitId ?? ""} onChange={(e) => { setUnitId(Number(e.target.value)); setRange({ start: null, end: null }); }} className="input mt-1.5">
            {l.units.map((u) => <option key={u.id} value={u.id}>{locale === "fa" ? u.name_fa : u.name_en} · {t.stay.unitCapacity(u.capacity_std)}</option>)}
          </select>
        </label>
      )}

      <div ref={pop} className="relative mt-5">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="grid w-full grid-cols-2 overflow-hidden rounded-lg2 border border-line text-start hover:border-ink">
          {([[t.search.checkIn, range.start], [t.search.checkOut, range.end]] as const).map(([label, v], i) => (
            <span key={i} className={`px-4 py-3 ${i === 0 ? "border-e border-line" : ""}`}>
              <span className="flex items-center gap-1.5 text-[11px] text-muted"><CalendarDays size={12} />{label}</span>
              <span className={`mt-0.5 block text-[14px] ${v ? "font-medium" : "text-ink-soft/70"}`}>{v ? formatDate(v, locale, { day: "numeric", month: "short" }) : t.search.selectDates}</span>
            </span>
          ))}
        </button>
        {open && (
          <div className="pop absolute end-0 top-full z-30 mt-2 w-[min(380px,calc(100vw-2rem))] rounded-xl2 border border-line bg-surface p-5 shadow-float">
            <DateRangePicker value={range} locale={locale} months={1} unavailable={unavSet} minNights={l.min_nights}
              labels={{ prev: t.calendar.prev, next: t.calendar.next, today: t.calendar.today }}
              hint={l.min_nights > 1 ? t.calendar.minNights(l.min_nights) : range.start && !range.end ? t.calendar.selectCheckOut : t.calendar.selectCheckIn}
              onChange={(r) => { setRange(r); if (r.start && r.end) setOpen(false); }} />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between rounded-lg2 border border-line px-4 py-3">
        <div><div className="text-[11px] text-muted">{t.booking.guests}</div><div className="text-[14px] font-medium">{t.search.guestsValue(guests)}</div></div>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="-" disabled={guests <= 1} onClick={() => setGuests(guests - 1)} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-30"><Minus size={15} /></button>
          <button type="button" aria-label="+" disabled={guests >= capMax} onClick={() => setGuests(guests + 1)} className="grid h-9 w-9 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-30"><Plus size={15} /></button>
        </div>
      </div>
      <p className="mt-1.5 px-1 text-xs text-muted">{t.stay.standardCapacity(unit?.capacity_std ?? l.capacity_std)} · {t.stay.maxCapacity(capMax)}</p>

      {problem && <p className="mt-4 rounded-md2 bg-surface-alt px-4 py-3 text-sm" role="alert">{problem}</p>}
      {err && <p className="mt-3 text-sm text-danger" role="alert">{err}</p>}

      <button type="button" onClick={reserve} disabled={!!range.start && !!range.end ? !canReserve : l.isOwner} className="btn-primary mt-5 w-full !py-4">
        {!user ? t.booking.loginFirst : range.start && range.end ? t.booking.reserve : t.booking.selectDates}
      </button>

      {quote?.ok && quote.available && (
        <div className="mt-5 space-y-2.5 border-t border-line pt-5">
          <div className={row}><span className="text-muted">{fmtMoney(Math.round(quote.subtotal / quote.nights), locale)} × {t.booking.nights(quote.nights)}</span><span>{fmtMoney(quote.subtotal, locale)}</span></div>
          {quote.discountAmount > 0 && <div className={row}><span className="text-muted">{t.booking.discount} ({fmtNum(quote.discountPercent, locale)}{locale === "fa" ? "٪" : "%"})</span><span>− {fmtMoney(quote.discountAmount, locale)}</span></div>}
          {quote.extraGuests > 0 && <div className={row}><span className="text-muted">{t.booking.extraGuests(quote.extraGuests)}</span><span>{fmtMoney(quote.extraGuestsFee, locale)}</span></div>}
          <div className={row}><span className="text-muted">{t.booking.serviceFee}</span><span>{fmtMoney(quote.serviceFee, locale)}</span></div>
          <div className="flex items-center justify-between border-t border-line pt-3 text-[16px] font-semibold"><span>{t.booking.total}</span><span>{fmtMoney(quote.total, locale)} {t.units.toman}</span></div>
        </div>
      )}
      <p className="mt-4 text-center text-xs text-muted">{t.booking.noCharge}</p>
    </div>
  );
}

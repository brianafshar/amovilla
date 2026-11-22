"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useApp } from "./Providers";
import { StatusBadge } from "./Booking";
import DateRangePicker, { type Range } from "./DateRangePicker";
import { AMENITY_ICON } from "./Icons";
import { api, ApiError } from "@/lib/client";
import { addDays, diffNights, formatDate } from "@/lib/dates";
import { href, imgUrl } from "@/lib/util";
import { fmtMoney, fmtNum } from "@/i18n";

interface L { id: number; type: string; title_fa: string; title_en: string; status: string; base_price: number; seed: string; scene: string; city_fa: string; city_en: string }
interface HB { code: string; listing_id: number; title_fa: string; title_en: string; guest_name: string | null; check_in: string; check_out: string; guests: number; total: number; status: string }
interface Thread { id: number; title_fa: string; title_en: string; guest_name: string | null; last_body: string | null }
interface City { slug: string; name_fa: string; name_en: string }
const TYPES = ["villa", "cottage", "apartment", "suite", "ecotourism", "complex"] as const;
const AMEN = ["wifi", "parking", "ac", "heating", "pool", "jacuzzi", "hotspring", "barbecue", "fireplace", "sauna", "kitchen", "tv", "sea_view", "forest_view", "pets", "washer", "gazebo", "playground"] as const;

/* ───── calendar ───── */
function HostCalendar({ listing }: { listing: L }) {
  const { t, locale } = useApp();
  const [days, setDays] = useState<Record<string, { blocked: boolean; price: number | null; booked: boolean }>>({});
  const [range, setRange] = useState<Range>({ start: null, end: null });
  const [price, setPrice] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api<{ days: typeof days }>(`/api/host/listings/${listing.id}/calendar`).then((r) => setDays(r.days)), [listing.id]);
  useEffect(() => { void load(); }, [load]);

  const dates = useMemo(() => {
    if (!range.start) return [];
    const end = range.end ?? addDays(range.start, 1);
    return Array.from({ length: diffNights(range.start, end) }, (_, i) => addDays(range.start!, i));
  }, [range]);
  async function act(action: "block" | "open" | "price" | "clear_price") {
    if (!dates.length) return;
    setMsg("");
    try {
      await api(`/api/host/listings/${listing.id}/calendar`, { method: "PUT", json: { dates, action, price: action === "price" ? Number(price) : undefined } });
      setMsg(t.host.saved); setRange({ start: null, end: null }); await load();
    } catch (e) { setMsg(e instanceof ApiError ? e.message : t.common.error); }
  }
  const entries = Object.entries(days).sort(([a], [b]) => (a < b ? -1 : 1)).filter(([, d]) => d.blocked || d.booked || d.price);
  return (
    <div className="card-xl p-6 md:p-8">
      <h3 className="text-lg font-semibold">{t.host.calendar}: {locale === "fa" ? listing.title_fa : listing.title_en}</h3>
      <p className="mb-5 mt-1 text-sm text-muted">{t.host.calendarHint}</p>
      <DateRangePicker value={range} onChange={setRange} locale={locale} labels={{ prev: t.calendar.prev, next: t.calendar.next, today: t.calendar.today }} hint={dates.length ? t.host.selectedDays(dates.length) : ""} />
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button className="btn-dark !py-2.5" disabled={!dates.length} onClick={() => act("block")}>{t.host.blockDays}</button>
        <button className="btn-outline !py-2.5" disabled={!dates.length} onClick={() => act("open")}>{t.host.openDays}</button>
        <input inputMode="numeric" dir="ltr" className="input !w-40" placeholder={t.units.toman} value={price} onChange={(e) => setPrice(e.target.value.replace(/\D/g, ""))} aria-label={t.host.setPrice} />
        <button className="btn-primary !py-2.5" disabled={!dates.length || !price} onClick={() => act("price")}>{t.host.setPrice}</button>
        <button className="btn-outline !py-2.5" disabled={!dates.length} onClick={() => act("clear_price")}>{t.host.clearPrice}</button>
        {msg && <span className="text-sm" role="status">{msg}</span>}
      </div>
      {entries.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {entries.slice(0, 60).map(([d, v]) => <span key={d} className="chip">{formatDate(d, locale, { day: "numeric", month: "short" })} · {v.booked ? t.host.booked : v.blocked ? t.host.blocked : ""}{v.price ? ` ${fmtMoney(v.price, locale)}` : ""}</span>)}
        </div>
      )}
    </div>
  );
}

/* ───── add listing ───── */
function AddListing({ cities, done }: { cities: City[]; done: () => void }) {
  const { t, locale } = useApp();
  const [f, setF] = useState({ type: "villa", title_fa: "", title_en: "", description_fa: "", description_en: "", city_slug: "", rooms: 2, area: 100, capacity_std: 4, capacity_max: 6, base_price: 3000000, weekend_price: 0, extra_person_fee: 300000, discount_percent: 0, instant_book: true, cancellation_policy: "moderate", amenities: [] as string[] });
  const [err, setErr] = useState(""); const [ok, setOk] = useState(false); const [busy, setBusy] = useState(false);
  const set = (k: string, v: unknown) => setF((s) => ({ ...s, [k]: v }));
  const num = (k: keyof typeof f, label: string) => (
    <label className="block text-xs text-muted">{label}<input type="number" min={0} className="input mt-1.5" value={Number(f[k])} onChange={(e) => set(k, Number(e.target.value))} /></label>
  );
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await api("/api/host/listings", { method: "POST", json: { ...f, weekend_price: f.weekend_price || null } }); setOk(true); done(); }
    catch (er) { setErr(er instanceof ApiError ? er.message : t.common.error); } finally { setBusy(false); }
  }
  if (ok) return <div className="card-xl p-10 text-center"><p>{t.host.form.submitted}</p></div>;
  return (
    <form onSubmit={submit} className="card-xl space-y-6 p-6 md:p-8">
      <h3 className="text-xl font-semibold">{t.host.addListing}</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-xs text-muted">{t.host.form.type}<select className="input mt-1.5" value={f.type} onChange={(e) => set("type", e.target.value)}>{TYPES.map((x) => <option key={x} value={x}>{t.types[x]}</option>)}</select></label>
        <label className="block text-xs text-muted">{t.host.form.city}<select required className="input mt-1.5" value={f.city_slug} onChange={(e) => set("city_slug", e.target.value)}><option value="" />{cities.map((c) => <option key={c.slug} value={c.slug}>{locale === "fa" ? c.name_fa : c.name_en}</option>)}</select></label>
        <label className="block text-xs text-muted">{t.host.form.titleFa}<input required minLength={3} className="input mt-1.5" value={f.title_fa} onChange={(e) => set("title_fa", e.target.value)} /></label>
        <label className="block text-xs text-muted">{t.host.form.titleEn}<input required minLength={3} dir="ltr" className="input mt-1.5" value={f.title_en} onChange={(e) => set("title_en", e.target.value)} /></label>
        <label className="block text-xs text-muted">{t.host.form.descFa}<textarea rows={3} className="mt-1.5 w-full rounded-lg2 border border-line bg-surface-alt p-4 text-sm outline-none focus:border-ink" value={f.description_fa} onChange={(e) => set("description_fa", e.target.value)} /></label>
        <label className="block text-xs text-muted">{t.host.form.descEn}<textarea rows={3} dir="ltr" className="mt-1.5 w-full rounded-lg2 border border-line bg-surface-alt p-4 text-sm outline-none focus:border-ink" value={f.description_en} onChange={(e) => set("description_en", e.target.value)} /></label>
        {num("rooms", t.host.form.rooms)}{num("area", t.host.form.area)}{num("capacity_std", t.host.form.capStd)}{num("capacity_max", t.host.form.capMax)}
        {num("base_price", t.host.form.basePrice)}{num("weekend_price", t.host.form.weekendPrice)}{num("extra_person_fee", t.host.form.extraFee)}{num("discount_percent", t.host.form.discount)}
        <label className="block text-xs text-muted">{t.host.form.policy}<select className="input mt-1.5" value={f.cancellation_policy} onChange={(e) => set("cancellation_policy", e.target.value)}><option value="flexible">{t.host.form.policyFlex}</option><option value="moderate">{t.host.form.policyMod}</option><option value="strict">{t.host.form.policyStrict}</option></select></label>
        <label className="flex items-center gap-3 pt-6 text-sm"><input type="checkbox" className="h-[18px] w-[18px] accent-ink" checked={f.instant_book} onChange={(e) => set("instant_book", e.target.checked)} />{t.host.form.instant}</label>
      </div>
      <div>
        <div className="mb-3 text-sm font-medium">{t.host.form.amenities}</div>
        <div className="flex flex-wrap gap-2">
          {AMEN.map((a) => { const I = AMENITY_ICON[a]; const on = f.amenities.includes(a); return <button type="button" key={a} aria-pressed={on} onClick={() => set("amenities", on ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])} className={`chip ${on ? "!border-ink !bg-ink !text-white" : ""}`}><I size={14} />{t.amenities[a]}</button>; })}
        </div>
      </div>
      {err && <p className="text-sm text-danger" role="alert">{err}</p>}
      <button className="btn-primary" disabled={busy}>{t.host.form.submit}</button>
    </form>
  );
}

/* ───── inbox ───── */
function Inbox() {
  const { t, locale } = useApp();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [msgs, setMsgs] = useState<{ id: number; sender_id: number; body: string }[]>([]);
  const [me, setMe] = useState(0); const [text, setText] = useState("");
  useEffect(() => { api<{ threads: Thread[] }>("/api/chat?inbox=1").then((r) => setThreads(r.threads)).catch(() => {}); }, []);
  const loadMsgs = useCallback(async (id: number) => { const r = await api<{ messages: typeof msgs; me: number }>(`/api/chat?threadId=${id}`); setMsgs(r.messages); setMe(r.me); }, []);
  useEffect(() => { if (open) void loadMsgs(open); }, [open, loadMsgs]);
  if (!threads.length) return <div className="card-xl p-12 text-center text-muted">{t.stay.chatEmpty}</div>;
  return (
    <div className="grid gap-4 md:grid-cols-[320px_1fr]">
      <div className="card-xl divide-y divide-line overflow-hidden">
        {threads.map((th) => <button key={th.id} onClick={() => setOpen(th.id)} className={`block w-full px-5 py-4 text-start hover:bg-surface-alt ${open === th.id ? "bg-surface-alt" : ""}`}><div className="text-sm font-medium">{th.guest_name ?? "—"}</div><div className="line-clamp-1 text-xs text-muted">{locale === "fa" ? th.title_fa : th.title_en}</div><div className="mt-1 line-clamp-1 text-sm">{th.last_body}</div></button>)}
      </div>
      <div className="card-xl p-5">
        {!open ? <p className="text-muted">{t.stay.chatWithHost}</p> : (
          <>
            <div className="max-h-80 min-h-40 space-y-2 overflow-y-auto rounded-lg2 bg-surface-alt p-4">{msgs.map((m) => <div key={m.id} className={`flex ${m.sender_id === me ? "justify-end" : ""}`}><span className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${m.sender_id === me ? "bg-ink text-white" : "bg-white"}`}>{m.body}</span></div>)}</div>
            <div className="mt-3 flex gap-2"><input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={t.stay.chatPlaceholder} onKeyDown={(e) => e.key === "Enter" && document.getElementById("host-send")?.click()} />
              <button id="host-send" className="btn-primary" onClick={async () => { if (!text.trim()) return; await api("/api/chat", { method: "POST", json: { threadId: open, body: text } }); setText(""); await loadMsgs(open); }}>{t.stay.send}</button></div>
          </>
        )}
      </div>
    </div>
  );
}

/* ───── main ───── */
export default function HostView() {
  const { t, locale, user, userLoaded, openLogin, refreshUser } = useApp();
  const [tab, setTab] = useState<"listings" | "bookings" | "inbox" | "add">("listings");
  const [listings, setListings] = useState<L[]>([]);
  const [bookings, setBookings] = useState<HB[]>([]);
  const [earnings, setEarnings] = useState(0);
  const [cities, setCities] = useState<City[]>([]);
  const [calFor, setCalFor] = useState<L | null>(null);
  const isHost = user && user.role !== "guest";

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([api<{ listings: L[] }>("/api/host/listings"), api<{ bookings: HB[]; earnings: number }>("/api/host/bookings")]);
    setListings(a.listings); setBookings(b.bookings); setEarnings(b.earnings);
  }, []);
  useEffect(() => { if (isHost) { void load(); api<{ cities: City[] }>("/api/cities").then((r) => setCities(r.cities)); } }, [isHost, load]);

  const shell = "mx-auto max-w-[1080px] px-3 pb-6 pt-24 sm:px-6 sm:pt-28";
  if (!userLoaded) return <div className={shell} />;
  if (!user || !isHost) {
    return (
      <div className={shell}><div className="card-xl p-10 text-center md:p-16"><h1 className="text-3xl font-semibold">{t.host.becomeTitle}</h1><p className="mx-auto mt-3 max-w-md text-muted">{t.host.becomeText}</p>
        <button className="btn-primary mt-7" onClick={async () => { if (!user) { openLogin(); return; } await api("/api/host/become", { method: "POST" }); await refreshUser(); }}>{user ? t.host.becomeCta : t.nav.login}</button></div></div>
    );
  }
  const tabs: [typeof tab, string][] = [["listings", t.host.myListings], ["bookings", t.host.bookings], ["inbox", t.stay.chatWithHost], ["add", t.host.addListing]];
  return (
    <div className={shell}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><h1 className="text-3xl font-semibold">{t.host.title}</h1><div className="rounded-lg2 bg-surface px-5 py-3 text-sm"><span className="text-muted">{t.host.earnings}: </span><b>{fmtMoney(earnings, locale)}</b> {t.units.toman}</div></div>
      <div className="mb-6 flex gap-2 overflow-x-auto" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium ${tab === k ? "bg-ink text-white" : "bg-surface hover:bg-line"}`}>{l}</button>)}</div>

      {tab === "listings" && (
        <div className="space-y-4">
          {listings.length === 0 && <div className="card-xl p-12 text-center text-muted">{t.host.noListings}</div>}
          {listings.map((l) => (
            <div key={l.id} className="card-xl flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgUrl(l.seed, l.scene)} alt="" className="h-28 w-full rounded-lg2 object-cover sm:w-40" />
              <div className="flex-1"><div className="font-semibold">{locale === "fa" ? l.title_fa : l.title_en}</div><div className="text-sm text-muted">{locale === "fa" ? l.city_fa : l.city_en} · {fmtMoney(l.base_price, locale)} {t.units.toman}</div><span className="mt-2 inline-block rounded-full bg-surface-alt px-3 py-1 text-xs">{t.host.status[l.status as keyof typeof t.host.status]}</span></div>
              <div className="flex gap-2"><Link className="btn-outline !py-2.5" href={href(locale, `/stay/${l.id}`)}>{t.nav.stays}</Link><button className="btn-dark !py-2.5" onClick={() => setCalFor(l)}>{t.host.calendar}</button></div>
            </div>
          ))}
          {calFor && <HostCalendar listing={calFor} />}
        </div>
      )}
      {tab === "bookings" && (
        <div className="space-y-3">
          {bookings.length === 0 && <div className="card-xl p-12 text-center text-muted">{t.host.noBookings}</div>}
          {bookings.map((b) => (
            <div key={b.code} className="card-xl flex flex-wrap items-center justify-between gap-4 p-5">
              <div><div className="font-medium">{locale === "fa" ? b.title_fa : b.title_en}</div><div className="text-sm text-muted">{b.guest_name ?? "—"} · {formatDate(b.check_in, locale)} – {formatDate(b.check_out, locale)} · {fmtNum(b.guests, locale)} {t.units.person}</div></div>
              <div className="flex items-center gap-3"><span className="font-semibold">{fmtMoney(b.total, locale)}</span><StatusBadge status={b.status} />
                {b.status === "pending_host" && <><button className="btn-primary !py-2" onClick={async () => { await api(`/api/host/bookings/${b.code}`, { method: "POST", json: { accept: true } }); await load(); }}>{t.admin.approve}</button><button className="btn-outline !py-2" onClick={async () => { await api(`/api/host/bookings/${b.code}`, { method: "POST", json: { accept: false } }); await load(); }}>{t.admin.reject}</button></>}</div>
            </div>
          ))}
        </div>
      )}
      {tab === "inbox" && <Inbox />}
      {tab === "add" && <AddListing cities={cities} done={() => { void load(); }} />}
    </div>
  );
}

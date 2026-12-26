import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { MapPin, Phone, Share2 } from "lucide-react";
import { api, ApiError, initializeCsrf } from "../lib/api";
import { coverOf, listOf, sectionOf, type ApiList, type Property } from "../lib/types";
import { faNum, toman } from "../lib/format";
import { quote } from "../lib/pricing";
import { Page } from "../components/Layout";
import DateRangePicker, { type Range } from "../components/DateRangePicker";
import MapPreview from "../components/MapPreview";
import PropertyCard from "../components/PropertyCard";
import { Carousel } from "../components/motion";
import NotFoundPage from "./NotFoundPage";

const box = "rounded-xl2 bg-surface p-5 md:p-8";
const input = "w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm outline-none focus:border-ink";

export default function PropertyPage() {
  const { slug } = useParams();
  const [p, setP] = useState<Property | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "missing" | "error">("loading");
  const [photo, setPhoto] = useState(0);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true; setState("loading"); setPhoto(0); setSimilar([]);
    api<Property>(`/properties/${slug}/`).then((v) => {
      if (!alive) return;
      setP(v); setState("ok");
      api<ApiList<Property>>(`/properties/?section=${v.section_type}`).then((l) => { if (alive) setSimilar(listOf(l).filter((x) => x.id !== v.id && x.city === v.city).slice(0, 8)); }).catch(() => undefined);
    }).catch((e) => { if (alive) setState(e instanceof ApiError && e.status === 404 ? "missing" : "error"); });
    return () => { alive = false; };
  }, [slug]);

  if (state === "missing") return <NotFoundPage />;
  if (state !== "ok" || !p) return <Page><main className="mx-auto max-w-[1280px] px-3 py-24 text-center text-sm text-muted">{state === "error" ? "دریافت اطلاعات ملک انجام نشد. دوباره تلاش کنید." : "در حال دریافت..."}</main></Page>;

  const images = p.media.filter((m) => m.media_type === "image");
  const cover = coverOf(p);
  const gallery = cover ? [cover, ...images.filter((m) => m.id !== cover.id)] : images;
  const videos = p.media.filter((m) => m.media_type === "video");
  const tour = p.media.find((m) => m.media_type === "virtual_tour");
  const share = () => navigator.share ? void navigator.share({ title: p.title, url: location.href }).catch(() => undefined) : void navigator.clipboard?.writeText(location.href).then(() => setCopied(true));

  return <Page>
    <main className="mx-auto max-w-[1280px] space-y-4 px-3 pb-4 pt-5 md:px-6">
      <section className={box}>
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div><h1 className="text-[1.5rem] font-semibold leading-[1.6] md:text-[2rem]">{p.title}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted"><MapPin size={14} />{p.province_name}، {p.city_name}{p.address_public && ` · ${p.address_public}`} · {p.property_type_name}</p></div>
          <div className="flex flex-wrap gap-2">
            {p.google_maps_url && <a href={p.google_maps_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-[13px] font-semibold"><MapPin size={15} />مشاهده روی نقشه</a>}
            <button onClick={share} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 text-[13px]"><Share2 size={15} />{copied ? "لینک کپی شد" : "اشتراک‌گذاری"}</button>
          </div>
        </div>
        {gallery.length > 0 && <>
          <img src={gallery[photo]?.media_url} alt={gallery[photo]?.alt_text || p.title} className="aspect-[4/3] w-full rounded-lg2 bg-surface-alt object-cover md:aspect-[21/9]" />
          {gallery.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto">{gallery.map((m, i) => <button key={m.id} onClick={() => setPhoto(i)} aria-label={`تصویر ${faNum(i + 1)}`} className={`shrink-0 overflow-hidden rounded-2xl border-2 ${i === photo ? "border-ink" : "border-transparent"}`}><img src={m.media_url} alt="" loading="lazy" className="h-16 w-24 object-cover" /></button>)}</div>}
        </>}
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr] lg:items-start">
        <div className="min-w-0 space-y-4">
          {p.attribute_values.length > 0 && <section className={box}><h2 className="mb-4 font-semibold">مشخصات</h2>
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">{p.attribute_values.map((a) => <div key={a.id} className="rounded-2xl bg-surface-alt px-4 py-3"><dt className="text-[11px] text-muted">{a.label}</dt><dd className="mt-1 text-sm font-semibold">{typeof a.value === "boolean" ? (a.value ? "دارد" : "ندارد") : typeof a.value === "number" ? faNum(a.value) : String(a.value)}</dd></div>)}</dl></section>}
          {p.description && <section className={box}><h2 className="mb-3 font-semibold">توضیحات</h2><p className="whitespace-pre-line text-sm leading-8 text-ink-soft">{p.description}</p></section>}
          {p.amenity_names.length > 0 && <section className={box}><h2 className="mb-4 font-semibold">امکانات</h2><div className="flex flex-wrap gap-2">{p.amenity_names.map((n) => <span key={n} className="rounded-full bg-surface-alt px-4 py-2 text-[13px]">{n}</span>)}</div></section>}
          {(videos.length > 0 || tour) && <section className={box}><h2 className="mb-4 font-semibold">ویدئو و تور</h2>{videos.map((v) => <video key={v.id} src={v.media_url} controls preload="metadata" className="mb-3 w-full rounded-lg2" />)}{tour && <a href={tour.media_url} target="_blank" rel="noreferrer" className="text-sm underline">مشاهدهٔ تور مجازی</a>}</section>}
        </div>
        <aside className={`${box} lg:sticky lg:top-28`}>
          {p.section_type === "short_stay" ? <Stay p={p} /> : <Viewing p={p} />}
          {p.contact_phone && <a href={`tel:${p.contact_phone}`} dir="ltr" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-full border border-line text-sm font-semibold"><Phone size={15} />{p.contact_phone}</a>}
        </aside>
      </div>

      {(p.google_maps_url || (p.latitude != null && p.longitude != null)) && <section className={box}><h2 className="mb-4 font-semibold">موقعیت روی نقشه</h2><MapPreview title={p.title} latitude={p.latitude} longitude={p.longitude} mapsUrl={p.google_maps_url} /></section>}

      {similar.length > 0 && <section className={box}><h2 className="mb-5 font-semibold">{sectionOf(p.section_type).title} در {p.city_name}</h2><Carousel label="ملک‌های مشابه">{similar.map((x) => <PropertyCard key={x.id} property={x} />)}</Carousel></section>}
    </main>
  </Page>;
}

function Stay({ p }: { p: Property }) {
  const [range, setRange] = useState<Range>({ start: null, end: null });
  const [holidays, setHolidays] = useState(new Set<string>());
  const [booked, setBooked] = useState<string[]>([]);
  useEffect(() => { api<string[]>(`/properties/${p.slug}/unavailable/`).then(setBooked).catch(() => undefined); }, [p.slug]);
  useEffect(() => { api<string[]>("/holidays/").then((v) => setHolidays(new Set(v))).catch(() => undefined); }, []);
  const base = p.base_price_per_night || 0;
  const q = range.start && range.end ? quote(range.start, range.end, base, p.weekend_price_per_night, holidays) : null;
  const row = (label: string, value: string) => <p className="flex justify-between gap-3 text-[13px]"><span className="text-muted">{label}</span><span>{value}</span></p>;
  return <div className="space-y-3">
    <p className="text-xl font-semibold">{toman(base)} <span className="text-xs text-muted">/ هر شب</span></p>
    {p.weekend_price_per_night && row("آخر هفته و تعطیلات", toman(p.weekend_price_per_night))}
    {p.extra_guest_price ? row("هر نفر اضافه (هر شب)", toman(p.extra_guest_price)) : null}
    {row("حداقل اقامت", `${faNum(p.minimum_nights || 1)} شب`)}
    <DateRangePicker value={range} onChange={setRange} unavailable={booked} minNights={p.minimum_nights || 1} months={1} />
    {q && q.nights > 0 && <div className="space-y-2 rounded-2xl bg-surface-alt p-4">
      {q.normal > 0 && row(`${faNum(q.normal)} شب عادی`, toman(q.normal * base))}
      {q.peak > 0 && row(`${faNum(q.peak)} شب آخر هفته/تعطیل`, toman(q.peak * (p.weekend_price_per_night || 0)))}
      <p className="flex justify-between border-t border-line pt-2 font-semibold"><span>جمع</span><span>{toman(q.total)}</span></p></div>}
    <Request p={p} range={range} total={q && q.nights > 0 ? q.total : null} />
  </div>;
}

function Request({ p, range, total }: { p: Property; range: Range; total: number | null }) {
  const attrs = (k: string) => Number(p.attribute_values.find((a) => a.key === k)?.value) || 0;
  const maxGuests = attrs("max_capacity") || attrs("capacity") || 30;
  const [v, setV] = useState({ first_name: "", last_name: "", phone: "", guests: 2 });
  const [msg, setMsg] = useState(""); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  if (done) return <p role="status" className="rounded-2xl bg-primary-soft p-4 text-sm leading-7">درخواست رزرو شما ثبت شد. همکاران ما برای هماهنگی نهایی و پرداخت با شما تماس می‌گیرند.</p>;
  async function submit(e: FormEvent) {
    e.preventDefault(); setMsg("");
    if (!range.start || !range.end) { setMsg("ابتدا تاریخ ورود و خروج را انتخاب کنید."); return; }
    setBusy(true);
    try {
      await initializeCsrf();
      await api("/bookings/viewing-requests/", { method: "POST", body: JSON.stringify({ property: p.slug, first_name: v.first_name, last_name: v.last_name, phone: v.phone, check_in: range.start, check_out: range.end, guests_count: v.guests, estimated_total: total }) });
      setDone(true);
    } catch (err) { setMsg(err instanceof ApiError ? err.message : "ارسال انجام نشد."); } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-3 border-t border-line pt-4">
    <label className="block text-[12px] text-muted">تعداد نفرات
      <select className={`${input} mt-1`} value={v.guests} onChange={(e) => setV({ ...v, guests: Number(e.target.value) })}>{Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{faNum(n)} نفر</option>)}</select></label>
    <input required className={input} placeholder="نام" value={v.first_name} onChange={(e) => setV({ ...v, first_name: e.target.value })} />
    <input required className={input} placeholder="نام خانوادگی" value={v.last_name} onChange={(e) => setV({ ...v, last_name: e.target.value })} />
    <input required className={input} dir="ltr" inputMode="tel" placeholder="09123456789" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
    {msg && <p role="alert" className="text-[12px] text-danger">{msg}</p>}
    <button disabled={busy} className="min-h-12 w-full rounded-full bg-primary text-sm font-semibold disabled:opacity-50">ثبت درخواست رزرو</button>
    <p className="text-[11px] leading-6 text-muted">پرداخت در این مرحله انجام نمی‌شود. پس از ثبت، با شما تماس می‌گیریم.</p>
  </form>;
}

function Viewing({ p }: { p: Property }) {
  const [v, setV] = useState({ first_name: "", last_name: "", phone: "" });
  const [msg, setMsg] = useState(""); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    try { await initializeCsrf(); await api("/bookings/viewing-requests/", { method: "POST", body: JSON.stringify({ ...v, property: p.slug }) }); setDone(true); }
    catch (err) { setMsg(err instanceof ApiError ? err.message : "ارسال انجام نشد."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-3">
    {p.section_type === "rent" ? <><p className="text-lg font-semibold">{toman(p.monthly_rent_amount || 0)} <span className="text-xs text-muted">/ ماه</span></p>{p.deposit_amount != null && <p className="text-[13px] text-muted">ودیعه: {toman(p.deposit_amount)}</p>}</>
      : <p className="text-lg font-semibold">{toman(p.sale_price || 0)}</p>}
    {done ? <p role="status" className="rounded-2xl bg-primary-soft p-4 text-sm">درخواست بازدید ثبت شد. با شما تماس می‌گیریم.</p> : <form onSubmit={submit} className="space-y-3">
      <input required className={input} placeholder="نام" value={v.first_name} onChange={(e) => setV({ ...v, first_name: e.target.value })} />
      <input required className={input} placeholder="نام خانوادگی" value={v.last_name} onChange={(e) => setV({ ...v, last_name: e.target.value })} />
      <input required className={input} dir="ltr" inputMode="tel" placeholder="09123456789" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} />
      {msg && <p role="alert" className="text-[12px] text-danger">{msg}</p>}
      <button disabled={busy} className="min-h-12 w-full rounded-full bg-primary text-sm font-semibold disabled:opacity-50">درخواست بازدید</button></form>}
  </div>;
}

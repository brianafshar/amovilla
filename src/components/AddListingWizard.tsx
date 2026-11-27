"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { useApp } from "./Providers";
import MoneyInput from "./MoneyInput";
import { AMENITY_ICON } from "./Icons";
import { api, errorText } from "@/lib/client";
import { fmtMoney, fmtNum } from "@/i18n";

interface City { slug: string; name_fa: string; name_en: string }
const TYPES = ["villa", "cottage", "apartment", "suite", "ecotourism", "complex"] as const;
const AMEN = ["wifi", "parking", "ac", "heating", "pool", "jacuzzi", "hotspring", "barbecue", "fireplace", "sauna", "kitchen", "tv", "sea_view", "forest_view", "pets", "washer", "gazebo", "playground"] as const;
const DRAFT = "amv_listing_draft";

const initial = { type: "villa", title_fa: "", title_en: "", description_fa: "", description_en: "", city_slug: "", rooms: 2, area: 100, capacity_std: 4, capacity_max: 6, capMaxTouched: false, base_price: "", weekend_price: "", extra_person_fee: "300000", discount_percent: 0, instant_book: true, cancellation_policy: "moderate", amenities: [] as string[] };
type F = typeof initial;

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium">{label}</label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs leading-5 text-muted">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1.5 text-xs text-danger">{error}</p>}
    </div>
  );
}

export default function AddListingWizard({ cities, done }: { cities: City[]; done: () => void }) {
  const { t, locale, toast } = useApp();
  const v = t.ux.validation;
  const [step, setStep] = useState(0);
  const [f, setF] = useState<F>(initial);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [restored, setRestored] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);

  // draft survives a closed tab (working memory / unfinished task)
  useEffect(() => { try { const d = localStorage.getItem(DRAFT); if (d) { setF({ ...initial, ...JSON.parse(d) }); setRestored(true); } } catch { /* ignore */ } }, []);
  useEffect(() => { if (!submitted) try { localStorage.setItem(DRAFT, JSON.stringify(f)); } catch { /* ignore */ } }, [f, submitted]);
  useEffect(() => { head.current?.focus({ preventScroll: false }); }, [step]);

  const set = <K extends keyof F>(k: K, val: F[K]) => { setF((s) => ({ ...s, [k]: val })); setErrs((e) => ({ ...e, [k]: "" })); };
  const base = Number(f.base_price) || 0;
  const suggestedWeekend = base ? Math.round((base * 1.25) / 50000) * 50000 : 0;

  function validate(s: number) {
    const e: Record<string, string> = {};
    if (s === 0) {
      if (f.title_fa.trim().length < 3) e.title_fa = f.title_fa.trim() ? v.short : v.required;
      if (f.title_en.trim().length < 3) e.title_en = f.title_en.trim() ? v.short : v.required;
      if (!f.city_slug) e.city_slug = v.city;
    }
    if (s === 1) {
      if (base < 100000) e.base_price = v.price;
      if (f.weekend_price && Number(f.weekend_price) < 100000) e.weekend_price = v.price;
      if (f.capacity_max < f.capacity_std) e.capacity_max = v.capMax;
    }
    setErrs(e);
    if (Object.keys(e).length) { setTimeout(() => document.getElementById(`w-${Object.keys(e)[0]}`)?.focus(), 0); return false; }
    return true;
  }
  const next = () => { if (validate(step)) setStep(step + 1); };

  async function submit() {
    if (!validate(0) || !validate(1)) { setStep(0); return; }
    setBusy(true);
    try {
      await api("/api/host/listings", { method: "POST", json: { ...f, capMaxTouched: undefined, base_price: base, weekend_price: Number(f.weekend_price) || null, extra_person_fee: Number(f.extra_person_fee) || 0 } });
      setSubmitted(true); try { localStorage.removeItem(DRAFT); } catch { /* ignore */ }
      toast(t.host.form.submitted); done();
    } catch (e) { toast(errorText(e, t), "error"); } finally { setBusy(false); }
  }

  if (submitted) return <div className="card-xl p-10 text-center"><span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-primary"><Check /></span><p className="mx-auto max-w-md">{t.host.form.submitted}</p></div>;

  const num = (id: keyof F, label: string, min = 0, hint?: string) => (
    <Field id={`w-${id}`} label={label} hint={hint} error={errs[id]}>
      <input id={`w-${id}`} type="number" inputMode="numeric" min={min} className="input" value={Number(f[id])} aria-describedby={hint ? `w-${id}-hint` : undefined}
        onChange={(e) => { const n = Math.max(0, Number(e.target.value) || 0); if (id === "capacity_std") setF((s) => ({ ...s, capacity_std: n, capacity_max: s.capMaxTouched ? s.capacity_max : n + 2 })); else if (id === "capacity_max") setF((s) => ({ ...s, capacity_max: n, capMaxTouched: true })); else set(id, n as never); }} />
    </Field>
  );
  const cityName = (c: City) => (locale === "fa" ? c.name_fa : c.name_en);

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (step < 2) next(); else void submit(); }} className="card-xl space-y-7 p-6 md:p-8" noValidate>
      <div>
        <div className="mb-3 flex items-center justify-between text-sm"><span className="text-muted">{t.ux.wizard.step(step + 1, 3)}</span>
          {(restored || f.title_fa || f.base_price) && <button type="button" className="text-muted underline underline-offset-4" onClick={() => { setF(initial); setRestored(false); setStep(0); try { localStorage.removeItem(DRAFT); } catch { /* ignore */ } }}>{t.ux.wizard.discard}</button>}</div>
        <div className="flex gap-2" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-ink" : "bg-line"}`} />)}</div>
        <h3 ref={head} tabIndex={-1} className="mt-5 text-xl font-semibold outline-none">{t.ux.wizard.titles[step]}</h3>
        {restored && step === 0 && <p className="mt-1 text-sm text-muted" role="status">{t.ux.wizard.draftRestored}</p>}
      </div>

      {step === 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          <Field id="w-type" label={t.host.form.type}><select id="w-type" className="input" value={f.type} onChange={(e) => set("type", e.target.value)}>{TYPES.map((x) => <option key={x} value={x}>{t.types[x]}</option>)}</select></Field>
          <Field id="w-city_slug" label={t.host.form.city} error={errs.city_slug}><select id="w-city_slug" className="input" aria-invalid={!!errs.city_slug} value={f.city_slug} onChange={(e) => set("city_slug", e.target.value)}><option value="" />{cities.map((c) => <option key={c.slug} value={c.slug}>{cityName(c)}</option>)}</select></Field>
          <Field id="w-title_fa" label={t.host.form.titleFa} hint={t.ux.hints.title} error={errs.title_fa}><input id="w-title_fa" className="input" aria-invalid={!!errs.title_fa} aria-describedby="w-title_fa-hint" value={f.title_fa} onChange={(e) => set("title_fa", e.target.value)} /></Field>
          <Field id="w-title_en" label={t.host.form.titleEn} error={errs.title_en}><input id="w-title_en" dir="ltr" className="input" aria-invalid={!!errs.title_en} value={f.title_en} onChange={(e) => set("title_en", e.target.value)} /></Field>
          <Field id="w-description_fa" label={t.host.form.descFa}><textarea id="w-description_fa" rows={4} className="w-full rounded-lg2 border border-line bg-surface-alt p-4 text-sm outline-none focus:border-ink" value={f.description_fa} onChange={(e) => set("description_fa", e.target.value)} /></Field>
          <Field id="w-description_en" label={t.host.form.descEn}><textarea id="w-description_en" dir="ltr" rows={4} className="w-full rounded-lg2 border border-line bg-surface-alt p-4 text-sm outline-none focus:border-ink" value={f.description_en} onChange={(e) => set("description_en", e.target.value)} /></Field>
        </div>
      )}

      {step === 1 && (
        <div className="grid gap-5 md:grid-cols-2">
          {num("rooms", t.host.form.rooms)}{num("area", t.host.form.area)}
          {num("capacity_std", t.host.form.capStd, 1)}{num("capacity_max", t.host.form.capMax, 1, t.ux.hints.capMax)}
          <Field id="w-base_price" label={t.host.form.basePrice} error={errs.base_price}><MoneyInput id="w-base_price" className="input" value={f.base_price} invalid={!!errs.base_price} onChange={(x) => set("base_price", x)} /></Field>
          <Field id="w-weekend_price" label={t.host.form.weekendPrice} hint={t.ux.hints.weekend} error={errs.weekend_price}>
            <MoneyInput id="w-weekend_price" className="input" value={f.weekend_price} invalid={!!errs.weekend_price} aria-describedby="w-weekend_price-hint" onChange={(x) => set("weekend_price", x)} />
            {suggestedWeekend > 0 && !f.weekend_price && <button type="button" className="chip mt-2 hover:border-ink" onClick={() => set("weekend_price", String(suggestedWeekend))}>{t.ux.wizard.use} {fmtMoney(suggestedWeekend, locale)} · {t.ux.wizard.suggestedWeekend}</button>}
          </Field>
          <Field id="w-extra_person_fee" label={t.host.form.extraFee} hint={t.ux.hints.extra}><MoneyInput id="w-extra_person_fee" className="input" value={f.extra_person_fee} onChange={(x) => set("extra_person_fee", x)} /></Field>
          <Field id="w-discount_percent" label={t.host.form.discount} hint={t.ux.hints.discount}><input id="w-discount_percent" type="number" inputMode="numeric" min={0} max={70} className="input" value={f.discount_percent} onChange={(e) => set("discount_percent", Math.min(70, Math.max(0, Number(e.target.value) || 0)))} /></Field>
          <Field id="w-policy" label={t.host.form.policy} hint={t.ux.hints.policy}><select id="w-policy" className="input" value={f.cancellation_policy} onChange={(e) => set("cancellation_policy", e.target.value)}><option value="flexible">{t.host.form.policyFlex}</option><option value="moderate">{t.host.form.policyMod}</option><option value="strict">{t.host.form.policyStrict}</option></select></Field>
          <div className="flex items-start gap-3 pt-7"><input id="w-instant" type="checkbox" className="mt-1 h-[18px] w-[18px] accent-ink" checked={f.instant_book} onChange={(e) => set("instant_book", e.target.checked)} /><label htmlFor="w-instant" className="text-sm"><span className="font-medium">{t.host.form.instant}</span><span className="mt-1 block text-xs text-muted">{t.ux.hints.instant}</span></label></div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-7">
          <fieldset><legend className="mb-3 text-sm font-medium">{t.host.form.amenities}</legend>
            <div className="flex flex-wrap gap-2">{AMEN.map((a) => { const I = AMENITY_ICON[a]; const on = f.amenities.includes(a); return <button type="button" key={a} aria-pressed={on} onClick={() => set("amenities", on ? f.amenities.filter((x) => x !== a) : [...f.amenities, a])} className={`chip !min-h-11 ${on ? "!border-ink !bg-ink !text-white" : "hover:border-ink"}`}><I size={14} />{t.amenities[a]}</button>; })}</div></fieldset>
          <div className="rounded-lg2 bg-surface-alt p-5"><h4 className="mb-3 text-sm font-semibold">{t.ux.wizard.summary}</h4>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div className="flex justify-between"><dt className="text-muted">{t.host.form.type}</dt><dd>{t.types[f.type as keyof typeof t.types]}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{t.host.form.city}</dt><dd>{cities.find((c) => c.slug === f.city_slug) ? cityName(cities.find((c) => c.slug === f.city_slug)!) : "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{t.stay.capacity}</dt><dd>{fmtNum(f.capacity_std, locale)}–{fmtNum(f.capacity_max, locale)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">{t.host.form.basePrice}</dt><dd>{fmtMoney(base, locale)}</dd></div>
            </dl></div>
        </div>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
        <button type="button" className="btn-outline" disabled={step === 0 || busy} onClick={() => setStep(step - 1)}>{t.ux.wizard.back}</button>
        {step < 2 ? <button type="submit" className="btn-dark">{t.ux.wizard.next}</button> : <button type="submit" className="btn-primary" disabled={busy}>{t.host.form.submit}</button>}
      </div>
    </form>
  );
}

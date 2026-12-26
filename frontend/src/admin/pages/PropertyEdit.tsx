import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowRight, ExternalLink, ImagePlus, Save, Trash2 } from "lucide-react";
import { api, ApiError } from "../../lib/api";
import { A, errMsg, faN, listAll, SECTION_OPTIONS, STATUS_LABEL, uploadForm } from "../lib";
import { Btn, Card, ErrorBox, Field, inputCls, Loading, PageHeader, Toggle, useConfirm, useToast , SearchSelect } from "../ui";
import { clearDraft, loadDraft, saveDraft, type Draft } from "../draft";
import MediaManager from "./MediaManager";

type Opt = { id: number; name: string };
type Province = Opt; type City = Opt & { province: number }; type Area = Opt & { city: number };
type PType = Opt & { applicable_sections: string[] };
type Amenity = Opt & { group: string; applicable_sections: string[] };
type Attr = { id: number; key: string; label: string; data_type: "text" | "number" | "boolean" | "choice"; unit: string; choices: string[]; applicable_sections: string[]; is_required: boolean };

type Form = {
  section_type: string; title: string; slug: string; property_type: string; description: string;
  province: string; city: string; area: string; address_public: string; google_maps_url: string; latitude: string; longitude: string; public_location_precision: string;
  status: string; is_featured: boolean; amenities: number[]; attrs: Record<number, string | boolean>;
  owner_name_private: string; owner_phone_private: string; show_owner_phone: boolean;
  base_price_per_night: string; weekend_price_per_night: string; extra_guest_price: string; minimum_nights: string; deposit_amount: string; monthly_rent_amount: string; sale_price: string;
};
const blank: Form = {
  section_type: "short_stay", title: "", slug: "", property_type: "", description: "", province: "", city: "", area: "", address_public: "", google_maps_url: "", latitude: "", longitude: "", public_location_precision: "approximate",
  status: "draft", is_featured: false, amenities: [], attrs: {}, owner_name_private: "", owner_phone_private: "", show_owner_phone: false,
  base_price_per_night: "", weekend_price_per_night: "", extra_guest_price: "", minimum_nights: "1", deposit_amount: "", monthly_rent_amount: "", sale_price: "",
};
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(/,/g, "")));
const inSection = (list: string[], s: string) => !list.length || list.includes(s);

export default function PropertyEdit() {
  const { id } = useParams(); const isNew = !id || id === "new";
  const nav = useNavigate(); const toast = useToast(); const { confirm, dialog } = useConfirm();
  const [f, setF] = useState<Form>(blank);
  const [errors, setErrors] = useState<Record<string, string[]>>({}); const [banner, setBanner] = useState("");
  const [loading, setLoading] = useState(!isNew); const [loadErr, setLoadErr] = useState(""); const [saving, setSaving] = useState(false);
  const [lk, setLk] = useState<{ provinces: Province[]; cities: City[]; types: PType[]; amenities: Amenity[]; attrs: Attr[] } | null>(null);
  const [files, setFiles] = useState<File[]>([]); // images picked before the property exists
  // "checking" -> look for a saved draft, "ask" -> waiting for the admin's choice, "editing" -> autosave on.
  const [draftState, setDraftState] = useState<"checking" | "ask" | "editing">("checking");
  const [draft, setDraft] = useState<Draft<Form> | null>(null);
  const created_ = useRef(false); // set once the property exists, so the draft is not written back
  const [areas, setAreas] = useState<Area[]>([]);
  const [meta, setMeta] = useState<{ slug: string; published_at: string | null; media_count: number } | null>(null);

  useEffect(() => {
    Promise.all([listAll<Province>("/provinces/"), listAll<City>("/cities/"), listAll<PType>("/property-types/"), listAll<Amenity>("/amenities/"), listAll<Attr>("/attribute-definitions/")])
      .then(([provinces, cities, types, amenities, attrs]) => setLk({ provinces, cities, types: types.filter((t: PType & { is_active?: boolean }) => t.is_active !== false), amenities: amenities.filter((a: Amenity & { is_active?: boolean }) => a.is_active !== false), attrs: attrs.filter((a: Attr & { is_active?: boolean }) => a.is_active !== false) }))
      .catch((e) => setLoadErr(errMsg(e, "دریافت گزینه‌ها ناموفق بود.")));
  }, []);

  const loadProperty = () => api<Record<string, any>>(A(`/properties/${id}/`)).then((p) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    const attrs: Record<number, string | boolean> = {};
    (p.attribute_values as { definition: number; value: unknown }[]).forEach((v) => { attrs[v.definition] = typeof v.value === "boolean" ? v.value : str(v.value); });
    setF({ ...blank, section_type: p.section_type, title: p.title, slug: p.slug, property_type: str(p.property_type), description: p.description, province: str(p.province), city: str(p.city), area: str(p.area),
      address_public: p.address_public, google_maps_url: p.google_maps_url || "", latitude: str(p.latitude), longitude: str(p.longitude), public_location_precision: p.public_location_precision, status: p.status, is_featured: p.is_featured,
      amenities: p.amenities, attrs, owner_name_private: p.owner_name_private, owner_phone_private: p.owner_phone_private, show_owner_phone: p.show_owner_phone,
      base_price_per_night: str(p.base_price_per_night), weekend_price_per_night: str(p.weekend_price_per_night), extra_guest_price: str(p.extra_guest_price), minimum_nights: str(p.minimum_nights), deposit_amount: str(p.deposit_amount), monthly_rent_amount: str(p.monthly_rent_amount), sale_price: str(p.sale_price) });
    setMeta({ slug: p.slug, published_at: p.published_at, media_count: p.media_count });
  });
  useEffect(() => {
    if (isNew) { setF(blank); setMeta(null); setLoading(false); return; }
    setLoading(true); loadProperty().catch((e) => setLoadErr(errMsg(e, "ملک پیدا نشد."))).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    created_.current = false; setDraft(null);
    if (!isNew) return;
    let alive = true; setDraftState("checking");
    void loadDraft<Form>().then((d) => { if (!alive) return; setDraft(d || null); setDraftState(d ? "ask" : "editing"); });
    return () => { alive = false; };
  }, [isNew]);
  useEffect(() => {
    if (!isNew || draftState !== "editing" || created_.current) return;
    if (!files.length && JSON.stringify(f) === JSON.stringify(blank)) void clearDraft();
    else void saveDraft<Form>({ form: f, files });
  }, [isNew, draftState, f, files]);
  function resume() { if (draft) { setF({ ...blank, ...draft.form }); setFiles(draft.files || []); } setDraftState("editing"); }
  function startOver() { void clearDraft(); setF(blank); setFiles([]); setDraftState("editing"); }
  useEffect(() => { if (f.city) listAll<Area>(`/areas/?city=${f.city}`).then(setAreas).catch(() => setAreas([])); else setAreas([]); }, [f.city]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const types = useMemo(() => (lk?.types || []).filter((t) => inSection(t.applicable_sections, f.section_type)), [lk, f.section_type]);
  const cities = useMemo(() => (lk?.cities || []).filter((c) => !f.province || String(c.province) === f.province), [lk, f.province]);
  const attrs = useMemo(() => (lk?.attrs || []).filter((a) => inSection(a.applicable_sections, f.section_type)), [lk, f.section_type]);
  const amenityGroups = useMemo(() => {
    const g: Record<string, Amenity[]> = {};
    (lk?.amenities || []).filter((a) => inSection(a.applicable_sections, f.section_type)).forEach((a) => (g[a.group || "سایر"] ||= []).push(a));
    return g;
  }, [lk, f.section_type]);

  function changeSection(s: string) {
    setF((x) => { const keep = (lk?.types || []).find((t) => String(t.id) === x.property_type && inSection(t.applicable_sections, s)); return { ...x, section_type: s, property_type: keep ? x.property_type : "" }; });
  }

  async function save() {
    setSaving(true); setErrors({}); setBanner("");
    const body: Record<string, unknown> = {
      section_type: f.section_type, title: f.title, slug: f.slug, property_type: f.property_type || null, description: f.description,
      province: f.province || null, city: f.city || null, area: f.area || null, address_public: f.address_public, google_maps_url: f.google_maps_url.trim(),
      latitude: f.latitude.trim() || null, longitude: f.longitude.trim() || null, public_location_precision: f.public_location_precision,
      status: f.status, is_featured: f.is_featured, amenities: f.amenities, owner_name_private: f.owner_name_private, owner_phone_private: f.owner_phone_private, show_owner_phone: f.show_owner_phone,
      base_price_per_night: num(f.base_price_per_night), weekend_price_per_night: num(f.weekend_price_per_night), extra_guest_price: num(f.extra_guest_price), minimum_nights: num(f.minimum_nights), deposit_amount: num(f.deposit_amount), monthly_rent_amount: num(f.monthly_rent_amount), sale_price: num(f.sale_price),
      attributes: attrs.filter((a) => f.attrs[a.id] !== undefined && f.attrs[a.id] !== "").map((a) => ({ definition: a.id, value: f.attrs[a.id] })),
    };
    try {
      if (isNew) {
        // A property can only go active once it has an image: create as draft, upload, then activate.
        const activate = f.status === "active" && files.length > 0;
        const created = await api<{ id: string }>(A("/properties/"), { method: "POST", body: JSON.stringify(activate ? { ...body, status: "draft" } : body) });
        created_.current = true; void clearDraft();
        const problems: string[] = [];
        for (const file of files) {
          const form = new FormData(); form.append("property", created.id); form.append("media_type", "image"); form.append("file", file);
          try { await uploadForm("/media/", form); } catch (err) { problems.push(`${file.name}: ${errMsg(err, "آپلود ناموفق بود.")}`); }
        }
        if (activate) {
          try { await api(A(`/properties/${created.id}/`), { method: "PATCH", body: JSON.stringify({ status: "active" }) }); }
          catch (err) { problems.push(`ملک پیش‌نویس ماند. ${err instanceof ApiError ? Object.values(err.fields).flat().join(" ") || err.message : ""}`); }
        }
        setFiles([]);
        if (problems.length) toast("err", problems.join(" | ")); else toast("ok", "ملک ساخته شد.");
        nav(`/admin/properties/${created.id}`, { replace: true });
      } else { await api(A(`/properties/${id}/`), { method: "PATCH", body: JSON.stringify(body) }); toast("ok", "تغییرات ذخیره شد."); await loadProperty(); }
    } catch (e) {
      if (e instanceof ApiError) { setErrors(e.fields); setBanner(Object.keys(e.fields).length ? "لطفاً فیلدهای مشخص‌شده را اصلاح کنید." : e.message); window.scrollTo({ top: 0, behavior: "smooth" }); }
      else setBanner("ارتباط با سرور برقرار نشد.");
    } finally { setSaving(false); }
  }
  async function remove() {
    if (!(await confirm("این ملک و همهٔ تصاویرش حذف شود؟ اگر درخواست بازدید دارد حذف نمی‌شود؛ در آن صورت آن را «بایگانی» کنید."))) return;
    try { await api(A(`/properties/${id}/`), { method: "DELETE" }); toast("ok", "ملک حذف شد."); nav("/admin/properties"); } catch (e) { toast("err", errMsg(e)); }
  }

  if (loadErr) return <ErrorBox>{loadErr}</ErrorBox>;
  if (!lk || loading || (isNew && draftState === "checking")) return <Loading />;
  if (isNew && draftState === "ask") return <Card title="یک ملک نیمه‌تمام دارید" subtitle={draft?.form.title ? `«${draft.form.title}»` : "اطلاعاتی که قبلاً وارد کرده‌اید ذخیره شده است."}>
    <p className="mb-5 text-sm">می‌خواهید از همان‌جا ادامه دهید؟ «شروع از اول» اطلاعات ذخیره‌شده را پاک می‌کند.</p>
    <div className="flex flex-wrap gap-2"><Btn variant="dark" onClick={resume}>ادامه می‌دهم</Btn><Btn variant="ghost" onClick={startOver}>شروع از اول</Btn></div>
  </Card>;
  const e = (k: string) => errors[k];
  const price = (k: keyof Form, label: string, help?: string) => <Field label={label} error={e(k)} help={help ?? (f[k] ? `${faN(num(String(f[k])) ?? 0)} تومان` : undefined)}>
    <input inputMode="numeric" dir="ltr" className={`${inputCls} text-left`} value={String(f[k])} onChange={(ev) => set(k, ev.target.value.replace(/[^\d]/g, "") as never)} /></Field>;
  const sec = f.section_type;

  return (
    <>
      <PageHeader title={isNew ? "ملک جدید" : f.title || "ویرایش ملک"} subtitle={isNew ? "ابتدا اطلاعات را ثبت کنید؛ بعد از ساخت، تصاویر اضافه می‌شود." : undefined}
        actions={<div className="flex gap-2"><Link to="/admin/properties"><Btn variant="ghost"><ArrowRight size={15} />ملک‌ها</Btn></Link>
          {!isNew && f.status === "active" && meta && <a href={`/property/${meta.slug}/`} target="_blank" rel="noreferrer"><Btn variant="ghost"><ExternalLink size={15} />مشاهده در سایت</Btn></a>}</div>} />
      {banner && <div role="alert" className="mb-4 rounded-2xl bg-danger/10 px-5 py-3.5 text-[13px] text-danger">{banner}{e("non_field_errors") && ` ${e("non_field_errors").join(" ")}`}</div>}

      <div className="space-y-4">
        <Card title="۱. بخش و اطلاعات پایه">
          <Field label="بخش *" error={e("section_type")} group>
            <div className="grid gap-2 md:grid-cols-3">{SECTION_OPTIONS.map((o) => <button key={o.value} type="button" aria-pressed={sec === o.value} onClick={() => changeSection(o.value)}
              className={`min-h-12 rounded-2xl border px-4 text-[13px] font-semibold transition ${sec === o.value ? "border-ink bg-primary" : "border-line bg-white hover:bg-surface-alt"}`}>{o.label}</button>)}</div></Field>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="عنوان *" error={e("title")} className="md:col-span-2"><input className={inputCls} value={f.title} maxLength={180} onChange={(ev) => set("title", ev.target.value)} placeholder="مثلاً ویلا استخردار جنگلی دوخوابه" /></Field>
            <Field label="نوع ملک *" error={e("property_type")} help={types.length ? undefined : "برای این بخش نوع ملکی تعریف نشده؛ از «انواع، امکانات و ویژگی‌ها» بسازید."}>
              <select className={inputCls} value={f.property_type} onChange={(ev) => set("property_type", ev.target.value)}><option value="">انتخاب کنید</option>{types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
            <Field label="اسلاگ (آدرس صفحه)" error={e("slug")} help="خالی بگذارید تا خودکار ساخته شود."><input dir="ltr" className={`${inputCls} text-left`} value={f.slug} onChange={(ev) => set("slug", ev.target.value)} /></Field>
            <Field label="توضیحات" error={e("description")} className="md:col-span-2"><textarea rows={5} className={inputCls} value={f.description} onChange={(ev) => set("description", ev.target.value)} /></Field>
          </div>
        </Card>

        <Card title="۲. موقعیت" subtitle="فقط استان‌ها و شهرهایی که در بخش «استان، شهر و منطقه» فعال کرده‌اید دیده می‌شوند.">
          <div className="grid gap-4 md:grid-cols-3">
            <Field group label="استان *" error={e("province")}><SearchSelect label="استان" value={f.province} onChange={(v) => setF((x) => ({ ...x, province: v, city: "", area: "" }))} options={lk.provinces.map((p) => ({ value: p.id, label: p.name }))} /></Field>
            <Field group label="شهر *" error={e("city")}><SearchSelect label="شهر" value={f.city} onChange={(v) => setF((x) => ({ ...x, city: v, area: "" }))} disabled={!f.province} options={cities.map((c) => ({ value: c.id, label: c.name }))} /></Field>
            <Field label="منطقه / محله" error={e("area")}><select className={inputCls} value={f.area} onChange={(ev) => set("area", ev.target.value)} disabled={!f.city}><option value="">— ندارد —</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
            <Field label="نشانی عمومی" error={e("address_public")} className="md:col-span-3" help="نشانی دقیق مالک را اینجا ننویسید؛ این متن در سایت نمایش داده می‌شود."><input className={inputCls} value={f.address_public} onChange={(ev) => set("address_public", ev.target.value)} /></Field>
            <Field label="لینک لوکیشن در گوگل مپ" error={e("google_maps_url")} className="md:col-span-3" help="در گوگل مپ مکان ملک را باز کنید ← Share ← Copy link و اینجا بچسبانید. در صفحهٔ آگهی دکمهٔ «مشاهده روی نقشه» می‌شود. اگر مختصات (عرض و طول) خالی بماند، سرور از روی لینک پرش می‌کند؛ اگر نشد، خودتان وارد کنید (در گوگل‌مپ روی نقطه راست‌کلیک و مختصات را کپی کنید). اگر موقعیت دقیق است، فقط وقتی بگذارید که مایل به نمایش عمومی آن هستید."><input dir="ltr" inputMode="url" className={`${inputCls} text-left`} value={f.google_maps_url} onChange={(ev) => set("google_maps_url", ev.target.value)} placeholder="https://maps.app.goo.gl/..." /></Field>
            <Field label="عرض جغرافیایی" error={e("latitude")}><input dir="ltr" inputMode="decimal" className={`${inputCls} text-left`} value={f.latitude} onChange={(ev) => set("latitude", ev.target.value)} placeholder="36.9021" /></Field>
            <Field label="طول جغرافیایی" error={e("longitude")}><input dir="ltr" inputMode="decimal" className={`${inputCls} text-left`} value={f.longitude} onChange={(ev) => set("longitude", ev.target.value)} placeholder="50.6812" /></Field>
            <Field label="دقت نمایش موقعیت" error={e("public_location_precision")}><select className={inputCls} value={f.public_location_precision} onChange={(ev) => set("public_location_precision", ev.target.value)}><option value="approximate">تقریبی (پیشنهادی)</option><option value="exact">دقیق</option></select></Field>
          </div>
        </Card>

        {isNew ? <Card title="۳. تصاویر و رسانه" subtitle="تصاویر هنگام «ساخت ملک» آپلود می‌شوند؛ اولین تصویر کاور است. ویدئو را بعد از ساخت اضافه کنید.">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-alt/50 px-5 py-6 text-[13px] hover:border-ink">
            <ImagePlus size={18} />انتخاب تصاویر (JPEG، PNG یا WebP؛ هر کدام تا ۱۵ مگابایت)
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(ev) => { const picked = Array.from(ev.target.files || []); setFiles((x) => [...x, ...picked]); ev.target.value = ""; }} />
          </label>
          {files.length > 0 && <ul className="mt-3 space-y-2">{files.map((file, i) => <li key={`${file.name}-${i}`} className="flex items-center justify-between gap-3 rounded-2xl bg-surface-alt px-4 py-2 text-[12px]">
            <span className="truncate" dir="ltr">{file.name}</span>
            <button type="button" aria-label="حذف تصویر" onClick={() => setFiles((x) => x.filter((_, k) => k !== i))} className="grid size-9 place-items-center rounded-full text-danger hover:bg-white"><Trash2 size={14} /></button></li>)}</ul>}
        </Card>
          : <MediaManager propertyId={id!} onChanged={() => void loadProperty()} />}

        {attrs.length > 0 && <Card title="مشخصات" subtitle="ویژگی‌های مخصوص این بخش (از ویژگی‌های تکمیلی تعریف می‌شوند).">
          {e("attributes") && <p role="alert" className="mb-3 text-[12px] text-danger">{e("attributes").join(" ")}</p>}
          <div className="grid gap-4 md:grid-cols-3">{attrs.map((a) => <Field key={a.id} group={a.data_type === "boolean"} label={`${a.label}${a.unit ? ` (${a.unit})` : ""}${a.is_required ? " *" : ""}`}>
            {a.data_type === "boolean" ? <Toggle checked={f.attrs[a.id] === true} onChange={(v) => set("attrs", { ...f.attrs, [a.id]: v })} label={f.attrs[a.id] === true ? "بله" : "خیر"} />
              : a.data_type === "choice" ? <select className={inputCls} value={String(f.attrs[a.id] ?? "")} onChange={(ev) => set("attrs", { ...f.attrs, [a.id]: ev.target.value })}><option value="">—</option>{a.choices.map((c) => <option key={c}>{c}</option>)}</select>
              : <input className={inputCls} inputMode={a.data_type === "number" ? "decimal" : undefined} value={String(f.attrs[a.id] ?? "")} onChange={(ev) => set("attrs", { ...f.attrs, [a.id]: ev.target.value })} />}</Field>)}</div></Card>}

        {Object.keys(amenityGroups).length > 0 && <Card title="امکانات">
          {Object.entries(amenityGroups).map(([g, list]) => <div key={g} className="mb-4 last:mb-0"><p className="mb-2 text-[11px] text-muted">{g}</p>
            <div className="flex flex-wrap gap-2">{list.map((a) => { const on = f.amenities.includes(a.id); return <button key={a.id} type="button" aria-pressed={on} onClick={() => set("amenities", on ? f.amenities.filter((x) => x !== a.id) : [...f.amenities, a.id])}
              className={`min-h-10 rounded-full border px-4 text-[12px] font-medium transition ${on ? "border-ink bg-primary" : "border-line bg-white hover:bg-surface-alt"}`}>{a.name}</button>; })}</div></div>)}</Card>}

        <Card title="قیمت و شرایط">
          <div className="grid gap-4 md:grid-cols-3">
            {sec === "short_stay" && <>{price("base_price_per_night", "قیمت پایه هر شب (تومان) *")}{price("weekend_price_per_night", "قیمت آخر هفته و تعطیلات (اختیاری)", f.weekend_price_per_night ? undefined : "چهارشنبه، پنجشنبه، جمعه و تعطیلات. خالی = همان قیمت پایه")}{price("extra_guest_price", "هزینه نفر اضافه (تومان)")}
              <Field label="حداقل شب اقامت *" error={e("minimum_nights")}><input inputMode="numeric" dir="ltr" className={`${inputCls} text-left`} value={f.minimum_nights} onChange={(ev) => set("minimum_nights", ev.target.value.replace(/\D/g, ""))} /></Field></>}
            {sec === "rent" && <>{price("deposit_amount", "مبلغ ودیعه / رهن (تومان)")}{price("monthly_rent_amount", "اجاره ماهانه (تومان) *")}</>}
            {sec === "sale" && price("sale_price", "قیمت کل (تومان) *")}
          </div></Card>

        <Card title="تماس مالک (خصوصی)" subtitle="این اطلاعات فقط برای ادمین است و در سایت نمایش داده نمی‌شود، مگر مجوز نمایش شماره را بدهید.">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="نام مالک" error={e("owner_name_private")}><input className={inputCls} value={f.owner_name_private} onChange={(ev) => set("owner_name_private", ev.target.value)} /></Field>
            <Field label="شماره مالک" error={e("owner_phone_private")}><input dir="ltr" inputMode="tel" className={`${inputCls} text-left`} value={f.owner_phone_private} onChange={(ev) => set("owner_phone_private", ev.target.value)} /></Field>
            <div className="md:col-span-2"><Toggle checked={f.show_owner_phone} onChange={(v) => set("show_owner_phone", v)} label="نمایش شمارهٔ مالک در سایت مجاز است" />{e("show_owner_phone") && <p role="alert" className="mt-1 text-[12px] text-danger">{e("show_owner_phone").join(" ")}</p>}</div></div></Card>

        <Card title="انتشار">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="وضعیت" error={e("status")} help={meta?.published_at ? undefined : "برای «فعال» بودن، ملک باید حداقل یک تصویر و همهٔ ویژگی‌های اجباری را داشته باشد."}>
              <select className={inputCls} value={f.status} onChange={(ev) => set("status", ev.target.value)}>{Object.entries(STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <div className="flex items-end"><Toggle checked={f.is_featured} onChange={(v) => set("is_featured", v)} label="ملک ویژه (نمایش در بخش‌های ویژه)" /></div>
          </div></Card>
      </div>

      <div className="sticky bottom-0 z-20 -mx-3 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-page/95 px-3 py-3 backdrop-blur md:-mx-6 md:px-6">
        <div>{!isNew && <Btn variant="danger" onClick={remove}><Trash2 size={15} />حذف ملک</Btn>}</div>
        <div className="flex gap-2"><Link to="/admin/properties"><Btn variant="ghost">انصراف</Btn></Link><Btn variant="dark" loading={saving} onClick={save}><Save size={15} />{isNew ? "ساخت ملک" : "ذخیره تغییرات"}</Btn></div>
      </div>
      {dialog}
    </>
  );
}

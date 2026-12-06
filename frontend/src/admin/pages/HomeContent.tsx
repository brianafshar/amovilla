import { useState } from "react";
import { Badge, PageHeader, Tabs, inputCls } from "../ui";
import CrudPage from "../CrudPage";
import { fmtDate, toLocalInput } from "../lib";

type Slide = { id: number; image_url: string; title: string; description: string; target_url: string; is_active: boolean; sort_order: number; starts_at: string | null; ends_at: string | null };
type Section = { id: number; section_type: string; title: string; subtitle: string; configuration: Record<string, any>; is_active: boolean; sort_order: number; see_all_url: string }; // eslint-disable-line @typescript-eslint/no-explicit-any
const TYPES = [
  { value: "latest_properties", label: "تازه‌ترین ملک‌ها" }, { value: "featured_properties", label: "ملک‌های ویژه" }, { value: "popular_destinations", label: "مقصدهای محبوب" },
  { value: "section_entries", label: "ورود به سه بخش" }, { value: "about", label: "درباره" }, { value: "cta", label: "فراخوان (CTA)" },
];
const SECTION_FILTER = [{ value: "", label: "همه بخش‌ها" }, { value: "short_stay", label: "اجاره کوتاه‌مدت" }, { value: "rent", label: "رهن و اجاره" }, { value: "sale", label: "خرید و فروش" }];
const state = (v: boolean) => <Badge tone={v ? "lime" : "gray"}>{v ? "فعال" : "خاموش"}</Badge>;

function ConfigEditor({ values, value, set }: { values: Record<string, any>; value: Record<string, any> | undefined; set: (v: any) => void }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const c = value || {}; const t = values.section_type as string;
  const patch = (k: string, v: unknown) => set({ ...c, [k]: v });
  if (["latest_properties", "featured_properties", "popular_destinations"].includes(t)) return <div className="grid gap-3 md:grid-cols-2">
    <label className="text-[12px]">تعداد موارد (۱ تا ۱۲)<input type="number" min={1} max={12} className={`${inputCls} mt-1.5`} value={c.limit ?? ""} onChange={(e) => patch("limit", e.target.value === "" ? undefined : Number(e.target.value))} /></label>
    {t !== "popular_destinations" && <label className="text-[12px]">فقط از بخش<select className={`${inputCls} mt-1.5`} value={c.section ?? ""} onChange={(e) => patch("section", e.target.value)}>{SECTION_FILTER.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>}</div>;
  if (t === "cta") return <div className="grid gap-3 md:grid-cols-2">
    <label className="text-[12px]">متن دکمه<input className={`${inputCls} mt-1.5`} value={c.button_label ?? ""} onChange={(e) => patch("button_label", e.target.value)} /></label>
    <label className="text-[12px]">لینک دکمه<input dir="ltr" className={`${inputCls} mt-1.5 text-left`} placeholder="/account" value={c.button_url ?? ""} onChange={(e) => patch("button_url", e.target.value)} /></label></div>;
  return <p className="text-[12px] text-muted">این نوع سکشن تنظیم اضافه ندارد.</p>;
}

export default function HomeContent() {
  const [tab, setTab] = useState<"slides" | "sections">("slides");
  return <>
    <PageHeader title="اسلایدر و سکشن‌های صفحه اصلی" subtitle="ترتیب با دکمه‌های بالا/پایین تعیین می‌شود. تغییرات بعد از ذخیره روی سایت اعمال می‌شود." />
    <Tabs value={tab} onChange={setTab} items={[{ key: "slides", label: "اسلایدر هیرو" }, { key: "sections", label: "سکشن‌ها" }]} />
    {tab === "slides" && <CrudPage<Slide> embedded paginated={false} reorderable search={false} title="اسلایدها" subtitle="تصویر افقی با کیفیت (ترجیحاً ۱۶:۹) بگذارید؛ متن خوانا روی تصویر با گرادیان تیره نمایش داده می‌شود." endpoint="/slides/" itemName="اسلاید" newLabel="اسلاید جدید" emptyText="هنوز اسلایدی نیست؛ تا آن موقع سایت از تصویر پیش‌فرض استفاده می‌کند."
      defaults={{ title: "", description: "", target_url: "", is_active: true, starts_at: "", ends_at: "" }}
      toValues={(r) => ({ ...r, image: undefined, starts_at: toLocalInput(r.starts_at), ends_at: toLocalInput(r.ends_at) })}
      columns={[{ header: "تصویر", cell: (r) => <img src={r.image_url} alt="" className="h-12 w-20 rounded-lg object-cover" /> }, { header: "عنوان", cell: (r) => <><b className="font-semibold">{r.title || "—"}</b><div className="text-[11px] text-muted" dir="ltr">{r.target_url}</div></> },
        { header: "زمان‌بندی", cell: (r) => r.starts_at || r.ends_at ? <span className="text-[11px]">{r.starts_at ? `از ${fmtDate(r.starts_at)}` : ""}<br />{r.ends_at ? `تا ${fmtDate(r.ends_at)}` : ""}</span> : "همیشه" }, { header: "وضعیت", cell: (r) => state(r.is_active) }]}
      fields={[{ name: "image", label: "تصویر", type: "image", previewKey: "image_url" }, { name: "title", label: "عنوان", type: "text", half: true }, { name: "target_url", label: "لینک مقصد", type: "text", dir: "ltr", half: true, placeholder: "/short-stay/", help: "مسیر داخلی یا https://" },
        { name: "description", label: "توضیح کوتاه", type: "text" }, { name: "starts_at", label: "شروع نمایش", type: "datetime", half: true, help: "خالی = از همین حالا" }, { name: "ends_at", label: "پایان نمایش", type: "datetime", half: true, help: "خالی = بدون پایان" },
        { name: "is_active", label: "وضعیت", type: "boolean", placeholder: "فعال" }]} />}
    {tab === "sections" && <CrudPage<Section> embedded paginated={false} reorderable search={false} title="سکشن‌ها" subtitle="خاموش‌کردن یا تغییر ترتیب سکشن‌ها بدون برنامه‌نویسی انجام می‌شود. هیرو همیشه اول است." endpoint="/sections/" itemName="سکشن" newLabel="سکشن جدید" emptyText="هنوز سکشنی تعریف نشده؛ سایت چیدمان پیش‌فرض را نشان می‌دهد."
      defaults={{ section_type: "latest_properties", title: "", subtitle: "", configuration: {}, see_all_url: "", is_active: true }}
      columns={[{ header: "نوع", cell: (r) => TYPES.find((t) => t.value === r.section_type)?.label }, { header: "عنوان", cell: (r) => <b className="font-semibold">{r.title || "—"}</b> }, { header: "وضعیت", cell: (r) => state(r.is_active) }]}
      fields={[{ name: "section_type", label: "نوع سکشن", type: "select", required: true, options: TYPES, half: true }, { name: "title", label: "عنوان", type: "text", half: true }, { name: "subtitle", label: "زیرعنوان", type: "text" },
        { name: "configuration", label: "تنظیمات", type: "custom", render: ({ value, values, set }) => <ConfigEditor values={values} value={value} set={set} /> },
        { name: "see_all_url", label: "لینک «مشاهده همه»", type: "text", dir: "ltr", half: true, placeholder: "/short-stay/search/" }, { name: "is_active", label: "وضعیت", type: "boolean", placeholder: "فعال", half: true }]} />}
  </>;
}

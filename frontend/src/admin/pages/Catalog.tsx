import { useState } from "react";
import { Badge, PageHeader, Tabs } from "../ui";
import CrudPage from "../CrudPage";
import { SECTION_LABEL, SECTION_OPTIONS } from "../lib";

type Typ = { id: number; name: string; slug: string; applicable_sections: string[]; is_active: boolean; sort_order: number };
type Amenity = Typ & { icon: string; group: string; is_filterable: boolean };
type Attr = { id: number; key: string; label: string; data_type: string; unit: string; choices: string[]; applicable_sections: string[]; is_required: boolean; is_filterable: boolean; is_public: boolean; sort_order: number; is_active: boolean };
const sections = (s: string[]) => s.length ? <div className="flex flex-wrap gap-1">{s.map((x) => <Badge key={x}>{SECTION_LABEL[x]}</Badge>)}</div> : <span className="text-muted">همه بخش‌ها</span>;
const active = (v: boolean) => <Badge tone={v ? "lime" : "gray"}>{v ? "فعال" : "غیرفعال"}</Badge>;
const SECTIONS_FIELD = { name: "applicable_sections", label: "بخش‌های مرتبط", type: "multiselect" as const, options: SECTION_OPTIONS, help: "اگر هیچ‌کدام انتخاب نشود، برای همهٔ بخش‌ها فعال است." };
const DATA_TYPES = [{ value: "text", label: "متن" }, { value: "number", label: "عدد" }, { value: "boolean", label: "بله/خیر" }, { value: "choice", label: "انتخابی" }];

export default function Catalog() {
  const [tab, setTab] = useState<"types" | "amenities" | "attributes" | "holidays">("types");
  return <>
    <PageHeader title="انواع ملک، امکانات و ویژگی‌ها" subtitle="هر چیزی که در فرم ملک و فیلترهای سایت دیده می‌شود از اینجا ساخته می‌شود." />
    <Tabs value={tab} onChange={setTab} items={[{ key: "types", label: "نوع ملک" }, { key: "amenities", label: "امکانات" }, { key: "attributes", label: "ویژگی‌های تکمیلی" }, { key: "holidays", label: "تعطیلات" }]} />
    {tab === "holidays" && <CrudPage<{ id: number; date: string; title: string }> embedded search={false} paginated={false} title="تعطیلات" subtitle="برای قیمت آخر هفته. تعطیلات ثابت شمسی خودکار حساب می‌شوند؛ تعطیلات قمری و اعلامی را اینجا اضافه کنید." endpoint="/holidays/" itemName="تعطیلی" newLabel="تعطیلی جدید" emptyText="تعطیلی اضافه‌ای ثبت نشده است."
      defaults={{ date: "", title: "" }} columns={[{ header: "تاریخ", cell: (r) => <span dir="ltr">{r.date}</span> }, { header: "مناسبت", cell: (r) => r.title || "—" }]}
      fields={[{ name: "date", label: "تاریخ شمسی", type: "text", required: true, dir: "ltr", half: true, placeholder: "1405/10/13" }, { name: "title", label: "مناسبت", type: "text", half: true }]} />}
    {tab === "types" && <CrudPage<Typ> embedded title="نوع ملک" endpoint="/property-types/" itemName="نوع ملک" newLabel="نوع جدید" emptyText="هنوز نوع ملکی تعریف نشده است."
      defaults={{ name: "", slug: "", applicable_sections: [], is_active: true, sort_order: 0 }}
      columns={[{ header: "نام", cell: (r) => <b className="font-semibold">{r.name}</b> }, { header: "بخش‌ها", cell: (r) => sections(r.applicable_sections) }, { header: "وضعیت", cell: (r) => active(r.is_active) }]}
      fields={[{ name: "name", label: "نام", type: "text", required: true, half: true }, { name: "slug", label: "اسلاگ (اختیاری)", type: "text", dir: "ltr", half: true }, SECTIONS_FIELD,
        { name: "sort_order", label: "ترتیب", type: "number", half: true }, { name: "is_active", label: "وضعیت", type: "boolean", placeholder: "فعال", half: true }]} />}
    {tab === "amenities" && <CrudPage<Amenity> embedded title="امکانات" endpoint="/amenities/" itemName="امکان" newLabel="امکان جدید" emptyText="هنوز امکاناتی تعریف نشده است."
      defaults={{ name: "", slug: "", icon: "", group: "", applicable_sections: [], is_filterable: true, is_active: true, sort_order: 0 }}
      columns={[{ header: "نام", cell: (r) => <b className="font-semibold">{r.name}</b> }, { header: "گروه", cell: (r) => r.group || "—" }, { header: "بخش‌ها", cell: (r) => sections(r.applicable_sections) }, { header: "وضعیت", cell: (r) => active(r.is_active) }]}
      fields={[{ name: "name", label: "نام", type: "text", required: true, half: true }, { name: "group", label: "گروه", type: "text", half: true, placeholder: "مثلاً رفاهی، تفریحی" },
        { name: "icon", label: "آیکون (نام Lucide)", type: "text", dir: "ltr", half: true, placeholder: "waves" }, { name: "slug", label: "اسلاگ (اختیاری)", type: "text", dir: "ltr", half: true }, SECTIONS_FIELD,
        { name: "sort_order", label: "ترتیب", type: "number", half: true }, { name: "is_filterable", label: "فیلتر", type: "boolean", placeholder: "قابل فیلتر در جست‌وجو", half: true }, { name: "is_active", label: "وضعیت", type: "boolean", placeholder: "فعال" }]} />}
    {tab === "attributes" && <CrudPage<Attr> embedded title="ویژگی‌های تکمیلی" subtitle="مثل متراژ، تعداد خواب، ظرفیت. در فرم ملک بر اساس بخش نمایش داده می‌شوند." endpoint="/attribute-definitions/" itemName="ویژگی" newLabel="ویژگی جدید" emptyText="هنوز ویژگی‌ای تعریف نشده است."
      defaults={{ key: "", label: "", data_type: "text", unit: "", choices: [], applicable_sections: [], is_required: false, is_filterable: false, is_public: true, sort_order: 0, is_active: true }}
      columns={[{ header: "عنوان", cell: (r) => <><b className="font-semibold">{r.label}</b><div className="text-[11px] text-muted" dir="ltr">{r.key}</div></> }, { header: "نوع", cell: (r) => DATA_TYPES.find((d) => d.value === r.data_type)?.label }, { header: "بخش‌ها", cell: (r) => sections(r.applicable_sections) },
        { header: "اجباری", cell: (r) => r.is_required ? <Badge tone="amber">اجباری</Badge> : "—" }, { header: "وضعیت", cell: (r) => active(r.is_active) }]}
      fields={[{ name: "label", label: "عنوان", type: "text", required: true, half: true }, { name: "key", label: "کلید (لاتین)", type: "text", required: true, dir: "ltr", half: true, help: "مثل bedrooms؛ بعد از ساخت تغییرش ندهید." },
        { name: "data_type", label: "نوع داده", type: "select", required: true, options: DATA_TYPES, half: true }, { name: "unit", label: "واحد", type: "text", half: true, placeholder: "متر، نفر..." },
        { name: "choices", label: "گزینه‌ها (هر خط یکی)", type: "lines", show: (v) => v.data_type === "choice" }, SECTIONS_FIELD,
        { name: "sort_order", label: "ترتیب", type: "number", half: true }, { name: "is_required", label: "اجباری", type: "boolean", placeholder: "برای انتشار ملک الزامی است", half: true },
        { name: "is_filterable", label: "فیلتر", type: "boolean", placeholder: "قابل فیلتر", half: true }, { name: "is_public", label: "نمایش", type: "boolean", placeholder: "در سایت نمایش داده شود", half: true }, { name: "is_active", label: "وضعیت", type: "boolean", placeholder: "فعال" }]} />}
  </>;
}

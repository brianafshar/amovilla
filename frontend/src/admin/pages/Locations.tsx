import { useEffect, useState } from "react";
import { Badge, PageHeader, Tabs } from "../ui";
import CrudPage from "../CrudPage";
import { faN, listAll } from "../lib";

type Province = { id: number; name: string; slug: string; is_active: boolean; sort_order: number; city_count: number };
type City = { id: number; province: number; province_name: string; name: string; slug: string; cover: string; is_active: boolean; show_on_home: boolean; sort_order: number; property_count: number };
type Area = { id: number; city: number; city_name: string; name: string; slug: string; is_active: boolean; sort_order: number };
const active = (v: boolean) => <Badge tone={v ? "lime" : "gray"}>{v ? "فعال" : "غیرفعال"}</Badge>;

export default function Locations() {
  const [tab, setTab] = useState<"provinces" | "cities" | "areas">("cities");
  const [provinces, setProvinces] = useState<Province[]>([]); const [cities, setCities] = useState<City[]>([]);
  const refresh = () => { void listAll<Province>("/provinces/").then(setProvinces); void listAll<City>("/cities/").then(setCities); };
  useEffect(refresh, []);
  const provinceOpts = provinces.map((p) => ({ value: p.id, label: p.name }));
  return <>
    <PageHeader title="استان، شهر و منطقه" subtitle="فقط مواردی که اینجا فعال کنید در انتخاب‌ها و سایت نمایش داده می‌شوند." />
    <Tabs value={tab} onChange={setTab} items={[{ key: "cities", label: "شهرها / مقصدها" }, { key: "provinces", label: "استان‌ها" }, { key: "areas", label: "مناطق و محله‌ها" }]} />
    {tab === "provinces" && <CrudPage<Province> embedded title="استان‌ها" endpoint="/provinces/" itemName="استان" newLabel="استان جدید" emptyText="هنوز استانی ثبت نشده است."
      defaults={{ name: "", slug: "", is_active: true, sort_order: 0 }} onChanged={refresh}
      columns={[{ header: "نام", cell: (r) => <b className="font-semibold">{r.name}</b> }, { header: "شهرها", cell: (r) => faN(r.city_count) }, { header: "وضعیت", cell: (r) => active(r.is_active) }]}
      fields={[{ name: "name", label: "نام استان", type: "text", required: true, half: true }, { name: "slug", label: "اسلاگ (اختیاری)", type: "text", dir: "ltr", half: true, help: "خالی بگذارید تا خودکار ساخته شود." },
        { name: "sort_order", label: "ترتیب نمایش", type: "number", half: true }, { name: "is_active", label: "وضعیت", type: "boolean", placeholder: "فعال", half: true }]} />}
    {tab === "cities" && <CrudPage<City> embedded title="شهرها / مقصدها" subtitle="شهرهای دارای «نمایش در صفحه اصلی» در بخش مقصدها دیده می‌شوند." endpoint="/cities/" itemName="شهر" newLabel="شهر جدید" emptyText="هنوز شهری ثبت نشده است. ابتدا یک استان بسازید."
      defaults={{ province: "", name: "", slug: "", description: "", cover_image_url: "", seo_title: "", seo_description: "", is_active: true, show_on_home: false, sort_order: 0 }} onChanged={refresh}
      columns={[{ header: "تصویر", cell: (r) => r.cover ? <img src={r.cover} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <span className="text-muted">—</span> },
        { header: "شهر", cell: (r) => <><b className="font-semibold">{r.name}</b><div className="text-[11px] text-muted">{r.province_name}</div></> },
        { header: "ملک", cell: (r) => faN(r.property_count) }, { header: "صفحه اصلی", cell: (r) => r.show_on_home ? <Badge tone="lime">نمایش</Badge> : <span className="text-muted">—</span> }, { header: "وضعیت", cell: (r) => active(r.is_active) }]}
      fields={[{ name: "province", label: "استان", type: "search-select", required: true, options: provinceOpts, half: true }, { name: "name", label: "نام شهر", type: "text", required: true, half: true },
        { name: "cover_image", label: "تصویر شاخص", type: "image", previewKey: "cover" },
        { name: "description", label: "توضیحات", type: "textarea" }, { name: "slug", label: "اسلاگ (اختیاری)", type: "text", dir: "ltr", half: true }, { name: "sort_order", label: "ترتیب نمایش", type: "number", half: true },
        { name: "seo_title", label: "عنوان سئو", type: "text", half: true }, { name: "seo_description", label: "توضیح سئو", type: "text", half: true },
        { name: "show_on_home", label: "نمایش در صفحه اصلی", type: "boolean", placeholder: "نمایش در مقصدهای صفحه اصلی", half: true }, { name: "is_active", label: "وضعیت", type: "boolean", placeholder: "فعال", half: true }]} />}
    {tab === "areas" && <CrudPage<Area> embedded title="مناطق و محله‌ها" endpoint="/areas/" itemName="منطقه" newLabel="منطقه جدید" emptyText="هنوز منطقه‌ای ثبت نشده است."
      defaults={{ city: "", name: "", slug: "", is_active: true, sort_order: 0 }}
      columns={[{ header: "منطقه", cell: (r) => <b className="font-semibold">{r.name}</b> }, { header: "شهر", cell: (r) => r.city_name }, { header: "وضعیت", cell: (r) => active(r.is_active) }]}
      fields={[{ name: "city", label: "شهر", type: "search-select", required: true, options: cities.map((c) => ({ value: c.id, label: `${c.name} (${c.province_name})` })), half: true }, { name: "name", label: "نام منطقه", type: "text", required: true, half: true },
        { name: "slug", label: "اسلاگ (اختیاری)", type: "text", dir: "ltr", half: true }, { name: "sort_order", label: "ترتیب نمایش", type: "number", half: true }, { name: "is_active", label: "وضعیت", type: "boolean", placeholder: "فعال" }]} />}
  </>;
}

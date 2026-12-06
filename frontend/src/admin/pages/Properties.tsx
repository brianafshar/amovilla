import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ImageOff, Plus, Star } from "lucide-react";
import { SECTION_LABEL, STATUS_LABEL, faN, fmtDate, useList } from "../lib";
import { Badge, Btn, Card, Empty, ErrorBox, Loading, PageHeader, Pager, inputCls, statusTone } from "../ui";

export type PropertyRow = { id: string; slug: string; title: string; section_type: string; status: string; is_featured: boolean; city_name: string; property_type_name: string; cover_url: string; media_count: number;
  base_price_per_night: number | null; monthly_rent_amount: number | null; sale_price: number | null; updated_at: string };
const price = (p: PropertyRow) => p.section_type === "short_stay" ? p.base_price_per_night : p.section_type === "rent" ? p.monthly_rent_amount : p.sale_price;

export default function Properties() {
  const [sp, setSp] = useSearchParams();
  const section = sp.get("section") || "", status = sp.get("status") || "";
  const [q, setQ] = useState(""); const [page, setPage] = useState(1);
  const list = useList<PropertyRow>("/properties/", { section: section || undefined, status: status || undefined, search: q || undefined, page });
  const setFilter = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n); setPage(1); };
  return <>
    <PageHeader title="ملک‌ها" subtitle="ثبت، ویرایش، انتشار و مدیریت تصاویر ملک‌ها" actions={<Link to="/admin/properties/new"><Btn><Plus size={16} />ملک جدید</Btn></Link>} />
    <Card>
      <div className="mb-4 flex flex-wrap gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="عنوان، شهر، مالک..." aria-label="جست‌وجو" className={`${inputCls} !w-auto min-w-[220px] flex-1 md:max-w-xs`} />
        <select aria-label="بخش" value={section} onChange={(e) => setFilter("section", e.target.value)} className={`${inputCls} !w-auto`}><option value="">همه بخش‌ها</option>{Object.entries(SECTION_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select aria-label="وضعیت" value={status} onChange={(e) => setFilter("status", e.target.value)} className={`${inputCls} !w-auto`}><option value="">همه وضعیت‌ها</option>{Object.entries(STATUS_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </div>
      {list.error ? <ErrorBox onRetry={list.reload}>{list.error}</ErrorBox> : list.loading && !list.data ? <Loading /> : !list.data?.results.length
        ? <Empty>{q || section || status ? "ملکی با این فیلتر پیدا نشد." : <>هنوز ملکی ثبت نشده است. <Link to="/admin/properties/new" className="font-semibold text-ink underline">اولین ملک را بسازید.</Link></>}</Empty>
        : <ul className="divide-y divide-line/70">{list.data.results.map((p) => <li key={p.id}>
          <Link to={`/admin/properties/${p.id}`} className="flex items-center gap-4 rounded-2xl px-2 py-3 transition hover:bg-surface-alt/60">
            <div className="grid h-16 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface-alt">{p.cover_url ? <img src={p.cover_url} alt="" loading="lazy" className="size-full object-cover" /> : <ImageOff size={20} className="text-muted" />}</div>
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><b className="truncate text-[14px] font-semibold">{p.title}</b>{p.is_featured && <Star size={14} className="shrink-0 fill-[#F5B301] text-[#F5B301]" aria-label="ویژه" />}</div>
              <div className="mt-1 text-[12px] text-muted">{SECTION_LABEL[p.section_type]} · {p.property_type_name} · {p.city_name}</div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]"><Badge tone={statusTone(p.status)}>{STATUS_LABEL[p.status]}</Badge>{p.media_count === 0 && <Badge tone="amber">بدون تصویر</Badge>}<span className="text-muted">{faN(p.media_count)} رسانه · ویرایش {fmtDate(p.updated_at)}</span></div></div>
            <div className="hidden shrink-0 text-end text-[13px] font-semibold md:block">{price(p) ? `${faN(price(p))} تومان` : "—"}</div>
          </Link></li>)}</ul>}
      {list.data && <Pager count={list.data.count} page={page} onPage={setPage} />}
    </Card></>;
}

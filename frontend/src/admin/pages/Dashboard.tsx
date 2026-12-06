import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowUpLeft, CalendarCheck, House, ImageOff, LayoutTemplate, MapPin } from "lucide-react";
import { api } from "../../lib/api";
import { A, errMsg, faN, SECTION_LABEL } from "../lib";
import { Card, ErrorBox, Loading, PageHeader } from "../ui";

type Stats = {
  properties: { by_section: Record<string, number>; by_status: Record<string, number>; total: number; active_without_image: number };
  viewing_requests: { new: number; open: number; last_7_days: number };
  bookings: { pending_payment: number; confirmed: number };
  locations: { active_cities: number; home_cities: number };
  content: { active_slides: number; active_sections: number };
};

function Stat({ label, value, to, icon: Icon, tone }: { label: string; value: number | string; to: string; icon: typeof House; tone?: boolean }) {
  return <Link to={to} className={`group flex flex-col justify-between rounded-lg2 p-5 transition ${tone ? "bg-primary" : "bg-white hover:bg-white/70"}`}>
    <div className="flex items-center justify-between"><span className="grid size-10 place-items-center rounded-full bg-surface-alt text-ink"><Icon size={18} /></span><ArrowUpLeft size={16} className="text-muted transition group-hover:text-ink" /></div>
    <div className="mt-6"><div className="text-3xl font-semibold">{faN(value)}</div><div className="mt-1 text-[12px] text-ink-soft">{label}</div></div></Link>;
}

export default function Dashboard() {
  const [s, setS] = useState<Stats | null>(null); const [err, setErr] = useState("");
  const load = () => api<Stats>(A("/dashboard/")).then(setS).catch((e) => setErr(errMsg(e, "دریافت آمار ناموفق بود.")));
  useEffect(() => { void load(); }, []);
  if (err) return <ErrorBox onRetry={() => { setErr(""); void load(); }}>{err}</ErrorBox>;
  if (!s) return <Loading />;
  const active = s.properties.by_status.active || 0, draft = s.properties.by_status.draft || 0;
  return <>
    <PageHeader title="داشبورد" subtitle="نمای کلی وضعیت ملک‌ها، بازدیدها و محتوای سایت" />
    {(s.properties.active_without_image > 0 || s.viewing_requests.new > 0) && <div className="mb-4 space-y-2">
      {s.viewing_requests.new > 0 && <Link to="/admin/viewing-requests?status=new" className="flex items-center gap-3 rounded-2xl bg-[#fff3d6] px-5 py-3.5 text-[13px] text-[#8a5a00]"><AlertTriangle size={17} />{faN(s.viewing_requests.new)} درخواست بازدید جدید منتظر بررسی است.</Link>}
      {s.properties.active_without_image > 0 && <div className="flex items-center gap-3 rounded-2xl bg-danger/10 px-5 py-3.5 text-[13px] text-danger"><ImageOff size={17} />{faN(s.properties.active_without_image)} ملک فعال بدون تصویر وجود دارد.</div>}
    </div>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat label="ملک فعال" value={active} to="/admin/properties?status=active" icon={House} tone />
      <Stat label="پیش‌نویس" value={draft} to="/admin/properties?status=draft" icon={House} />
      <Stat label="بازدید باز" value={s.viewing_requests.open} to="/admin/viewing-requests" icon={CalendarCheck} />
      <Stat label="رزرو در انتظار پرداخت" value={s.bookings.pending_payment} to="/admin/bookings?status=pending_payment" icon={CalendarCheck} />
    </div>
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <Card title="ملک فعال به تفکیک بخش">
        <ul className="space-y-3">{Object.entries(SECTION_LABEL).map(([k, l]) => <li key={k} className="flex items-center justify-between text-sm"><span>{l}</span><span className="font-semibold">{faN(s.properties.by_section[k] || 0)}</span></li>)}</ul></Card>
      <Card title="محتوای صفحه اصلی">
        <ul className="space-y-3 text-sm">
          <li className="flex items-center justify-between"><span className="flex items-center gap-2"><LayoutTemplate size={15} />اسلاید فعال</span><Link to="/admin/home" className="font-semibold underline underline-offset-4">{faN(s.content.active_slides)}</Link></li>
          <li className="flex items-center justify-between"><span className="flex items-center gap-2"><LayoutTemplate size={15} />سکشن فعال</span><Link to="/admin/home" className="font-semibold underline underline-offset-4">{faN(s.content.active_sections)}</Link></li>
          <li className="flex items-center justify-between"><span className="flex items-center gap-2"><MapPin size={15} />مقصد نمایش‌داده‌شده در صفحه اصلی</span><Link to="/admin/locations" className="font-semibold underline underline-offset-4">{faN(s.locations.home_cities)}</Link></li>
        </ul></Card>
    </div></>;
}

import { Phone, MessageSquare } from "lucide-react";
import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { api } from "../../lib/api";
import { A, BOOKING_STATUS, errMsg, faN, fmtDate, fromLocalInput, INTEREST_LABEL, SECTION_LABEL, toLocalInput, useList, VIEWING_STATUS } from "../lib";
import { Badge, Btn, Card, Empty, ErrorBox, Field, inputCls, Loading, Modal, PageHeader, Pager, statusTone, Tabs, useConfirm, useToast } from "../ui";

type VR = { id: string; property: string; property_title: string; property_slug: string; property_section: string; customer_mobile: string; first_name: string; last_name: string; phone: string; status: string; admin_note: string; scheduled_at: string | null; completed_at: string | null; customer_interest_status: string; created_at: string; check_in: string | null; check_out: string | null; guests_count: number | null; estimated_total: number | null; booking_id: string | null; booking_status: string | null };
const STAY_STATUS: Record<string, string> = { ...VIEWING_STATUS, scheduled: "رزرو تأیید شد", done: "اقامت انجام شد" };
const statusLabels = (r: { property_section: string }) => (r.property_section === "short_stay" ? STAY_STATUS : VIEWING_STATUS);
const dayFa = (iso: string) => new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium" }).format(new Date(iso));
const SECTION_TABS = [{ key: "", label: "همه" }, { key: "short_stay", label: "کوتاه‌مدت" }, { key: "rent", label: "رهن و اجاره" }, { key: "sale", label: "خرید و فروش" }];
const contactBtn = "inline-flex size-9 items-center justify-center rounded-full border border-line hover:bg-surface-alt";
const stayDates = (r: VR) => (r.check_in && r.check_out ? `${dayFa(r.check_in)} تا ${dayFa(r.check_out)}` : "—");

function StatusFilter({ value, onChange, labels }: { value: string; onChange: (v: string) => void; labels: Record<string, string> }) {
  return <select aria-label="فیلتر وضعیت" value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} !w-auto min-w-[170px]`}>
    <option value="">همه وضعیت‌ها</option>{Object.entries(labels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>;
}

export function ViewingRequests() {
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const status = sp.get("status") || ""; const section = sp.get("section") || ""; const [page, setPage] = useState(1); const [q, setQ] = useState("");
  const list = useList<VR>("/viewing-requests/", { status: status || undefined, section: section || undefined, page, search: q || undefined });
  const setFilter = (next: { status?: string; section?: string }) => { const m = { status, section, ...next }; setSp(Object.fromEntries(Object.entries(m).filter(([, x]) => x))); setPage(1); };
  const [amount, setAmount] = useState("");
  const [edit, setEdit] = useState<VR | null>(null);
  const [form, setForm] = useState({ status: "new", scheduled_at: "", admin_note: "" });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<Record<string, string[]>>({});
  const open = (r: VR) => { setEdit(r); setErr({}); setAmount(r.estimated_total != null ? String(r.estimated_total) : ""); setForm({ status: r.status, scheduled_at: toLocalInput(r.scheduled_at), admin_note: r.admin_note }); };
  async function save() {
    if (!edit) return; setBusy(true); setErr({});
    try {
      await api(A(`/viewing-requests/${edit.id}/`), { method: "PATCH", body: JSON.stringify({ status: form.status, scheduled_at: fromLocalInput(form.scheduled_at), admin_note: form.admin_note }) });
      toast("ok", "درخواست به‌روزرسانی شد."); setEdit(null); list.reload();
    } catch (e) { const f = (e as { fields?: Record<string, string[]> }).fields || {}; setErr(f); if (!Object.keys(f).length) toast("err", errMsg(e)); } finally { setBusy(false); }
  }
  async function makeBooking() {
    if (!edit) return; setBusy(true);
    try {
      await api(A(`/viewing-requests/${edit.id}/create-booking/`), { method: "POST", body: JSON.stringify({ total_amount: Number(amount.replace(/\D/g, "")) }) });
      toast("ok", "رزرو ساخته شد و در انتظار پرداخت است."); setEdit(null); list.reload();
    } catch (e) { toast("err", errMsg(e)); } finally { setBusy(false); }
  }
  return <>
    <PageHeader title="درخواست‌ها" subtitle="درخواست رزرو اقامتگاه‌ها و درخواست بازدید رهن/اجاره و خرید. با متقاضی تماس بگیرید و وضعیت را ثبت کنید." />
    <Tabs value={section} onChange={(v) => setFilter({ section: v })} items={SECTION_TABS} />
    <Card>
      <div className="mb-4 flex flex-wrap gap-3">
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="نام، شماره یا ملک..." aria-label="جست‌وجو" className={`${inputCls} !w-auto min-w-[220px]`} />
        <StatusFilter value={status} labels={VIEWING_STATUS} onChange={(v) => setFilter({ status: v })} /></div>
      {list.error ? <ErrorBox onRetry={list.reload}>{list.error}</ErrorBox> : list.loading && !list.data ? <Loading /> : !list.data?.results.length ? <Empty>درخواستی پیدا نشد.</Empty> :
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-[13px]"><thead><tr className="border-b border-line text-[11px] text-muted">{["متقاضی", "ملک", "تماس", "بازدید / اقامت", "وضعیت", "ثبت"].map((h) => <th key={h} className="px-3 py-3 text-start font-medium">{h}</th>)}<th /></tr></thead>
          <tbody>{list.data.results.map((r) => <tr key={r.id} className="cursor-pointer border-b border-line/60 last:border-0 hover:bg-surface-alt/50" onClick={() => open(r)}>
            <td className="px-3 py-3 font-semibold">{r.first_name} {r.last_name}</td>
            <td className="px-3 py-3">{r.property_title}<div className="text-[11px] text-muted">{SECTION_LABEL[r.property_section]}</div></td>
            <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}><div className="flex items-center gap-2"><span dir="ltr">{r.phone}</span><a className={contactBtn} href={`tel:${r.phone}`} aria-label="تماس"><Phone size={14} /></a><a className={contactBtn} href={`sms:${r.phone}`} aria-label="پیامک"><MessageSquare size={14} /></a></div></td><td className="px-3 py-3">{r.property_section === "short_stay" ? <>{stayDates(r)}<div className="text-[11px] text-muted">{faN(r.guests_count ?? 0)} نفر</div></> : fmtDate(r.scheduled_at)}</td>
            <td className="px-3 py-3"><Badge tone={statusTone(r.status)}>{statusLabels(r)[r.status]}</Badge></td><td className="px-3 py-3 text-muted">{fmtDate(r.created_at)}</td>
            <td className="px-3 py-3 text-end"><Btn small variant="ghost">مدیریت</Btn></td></tr>)}</tbody></table></div>}
      {list.data && <Pager count={list.data.count} page={page} onPage={setPage} />}
    </Card>
    <Modal open={!!edit} onClose={() => !busy && setEdit(null)} title={edit?.property_section === "short_stay" ? "مدیریت درخواست رزرو" : "مدیریت درخواست بازدید"} footer={<><Btn variant="ghost" onClick={() => setEdit(null)}>انصراف</Btn><Btn variant="dark" loading={busy} onClick={save}>ذخیره</Btn></>}>
      {edit && <div className="space-y-4">
        <div className="rounded-2xl bg-surface-alt p-4 text-[13px] leading-7">
          <div className="flex flex-wrap items-center gap-2"><b>{edit.first_name} {edit.last_name}</b><span dir="ltr">{edit.phone}</span><a className={contactBtn} href={`tel:${edit.phone}`} aria-label="تماس"><Phone size={15} /></a><a className={contactBtn} href={`sms:${edit.phone}`} aria-label="پیامک"><MessageSquare size={15} /></a></div>
          <div>ملک: <Link className="underline" to={`/admin/properties/${edit.property}`}>{edit.property_title}</Link></div>
          {edit.property_section === "short_stay" && <div>اقامت: {stayDates(edit)} · {faN(edit.guests_count ?? 0)} نفر{edit.estimated_total != null && <> · برآورد قیمت: {faN(edit.estimated_total)} تومان</>}</div>}
          <div className="text-muted">ثبت: {fmtDate(edit.created_at)}{edit.property_section !== "short_stay" && <> · علاقهٔ مشتری پس از بازدید: {INTEREST_LABEL[edit.customer_interest_status] ?? "—"}</>}</div></div>
        {edit.property_section === "short_stay" && (edit.booking_id
          ? <div className="rounded-2xl bg-primary-soft p-4 text-[13px]">رزرو ساخته شده است ({BOOKING_STATUS[edit.booking_status || ""]}). <Link className="font-semibold underline" to="/admin/bookings">مشاهده در رزروها</Link></div>
          : !["cancelled", "closed"].includes(edit.status) && <div className="space-y-3 rounded-2xl border border-line p-4">
            <p className="text-[13px] leading-7">بعد از هماهنگی تلفنی، با مبلغ نهایی رزرو را بسازید. رزرو در وضعیت «در انتظار پرداخت» می‌رود و تاریخ‌ها تا ثبت پرداخت بسته نمی‌شوند.</p>
            <Field label="مبلغ نهایی (تومان)"><input inputMode="numeric" dir="ltr" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
            <Btn variant="primary" loading={busy} onClick={makeBooking} disabled={!amount}>تأیید و ساخت رزرو</Btn></div>)}
        <Field label="وضعیت" error={err.status}><select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>{Object.entries(edit ? statusLabels(edit) : VIEWING_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        {edit.property_section !== "short_stay" && <Field label="زمان نهایی بازدید" error={err.scheduled_at} help="برای وضعیت «زمان تأیید شد» الزامی است."><input type="datetime-local" dir="ltr" className={inputCls} value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} /></Field>}
        <Field label="یادداشت داخلی" help="فقط برای ادمین‌ها؛ مشتری نمی‌بیند."><textarea rows={3} className={inputCls} value={form.admin_note} onChange={(e) => setForm({ ...form, admin_note: e.target.value })} /></Field>
      </div>}
    </Modal></>;
}

type Booking = { id: string; guest_mobile: string; guest_name: string; property_title: string; property_slug: string; check_in: string; check_out: string; guests_count: number; total_amount: number; status: string; allowed_transitions: string[]; created_at: string };
const BOOKING_ACTION: Record<string, string> = { confirmed: "ثبت پرداخت", cancelled: "لغو رزرو", expired: "منقضی شد" };
export function Bookings() {
  const toast = useToast(); const { confirm, dialog } = useConfirm();
  const [sp, setSp] = useSearchParams(); const status = sp.get("status") || ""; const [page, setPage] = useState(1);
  const list = useList<Booking>("/bookings/", { status: status || undefined, page });
  async function change(b: Booking, to: string) {
    const text = to === "confirmed" ? "پرداخت این رزرو ثبت شود؟ از این لحظه تاریخ‌های اقامت در سایت بسته (پر) می‌شوند." : `وضعیت رزرو به «${BOOKING_STATUS[to]}» تغییر کند؟`;
    if (!(await confirm(text, to === "cancelled" || to === "expired"))) return;
    try { await api(A(`/bookings/${b.id}/`), { method: "PATCH", body: JSON.stringify({ status: to }) }); toast("ok", "وضعیت رزرو تغییر کرد."); list.reload(); } catch (e) { toast("err", errMsg(e)); }
  }
  return <>
    <PageHeader title="رزروها" subtitle="رزروهای اجاره کوتاه‌مدت. پرداخت آنلاین هنوز متصل نیست: بعد از دریافت پول، «ثبت پرداخت» را بزنید تا تاریخ‌ها در سایت بسته شوند." />
    <Card>
      <div className="mb-4"><StatusFilter value={status} labels={BOOKING_STATUS} onChange={(v) => { setSp(v ? { status: v } : {}); setPage(1); }} /></div>
      {list.error ? <ErrorBox onRetry={list.reload}>{list.error}</ErrorBox> : list.loading && !list.data ? <Loading /> : !list.data?.results.length ? <Empty>رزروی ثبت نشده است.</Empty> :
        <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-[13px]"><thead><tr className="border-b border-line text-[11px] text-muted">{["مهمان", "ملک", "ورود تا خروج", "نفرات", "مبلغ (تومان)", "وضعیت"].map((h) => <th key={h} className="px-3 py-3 text-start font-medium">{h}</th>)}<th /></tr></thead>
          <tbody>{list.data.results.map((b) => <tr key={b.id} className="border-b border-line/60 last:border-0">
            <td className="px-3 py-3 font-semibold">{b.guest_name || "—"}<div className="flex items-center gap-2 text-[11px] font-normal text-muted"><span dir="ltr">{b.guest_mobile}</span>{b.guest_mobile && <><a className={contactBtn} href={`tel:${b.guest_mobile}`} aria-label="تماس"><Phone size={13} /></a><a className={contactBtn} href={`sms:${b.guest_mobile}`} aria-label="پیامک"><MessageSquare size={13} /></a></>}</div></td><td className="px-3 py-3">{b.property_title}</td>
            <td className="px-3 py-3">{new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium" }).format(new Date(b.check_in))} تا {new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium" }).format(new Date(b.check_out))}</td>
            <td className="px-3 py-3">{faN(b.guests_count)}</td><td className="px-3 py-3">{faN(b.total_amount)}</td><td className="px-3 py-3"><Badge tone={statusTone(b.status)}>{BOOKING_STATUS[b.status]}</Badge></td>
            <td className="space-x-reverse space-x-1 px-3 py-3 text-end">{b.allowed_transitions.map((t) => <Btn key={t} small variant={t === "confirmed" ? "primary" : "ghost"} onClick={() => change(b, t)}>{BOOKING_ACTION[t] || BOOKING_STATUS[t]}</Btn>)}</td></tr>)}</tbody></table></div>}
      {list.data && <Pager count={list.data.count} page={page} onPage={setPage} />}
    </Card>{dialog}</>;
}

type Log = { id: number; actor_mobile: string; action: string; entity_type: string; entity_label: string; summary: Record<string, unknown>; created_at: string };
const ACTION: Record<string, string> = { create: "ایجاد", update: "ویرایش", delete: "حذف", reorder: "تغییر ترتیب" };
const ENTITY: Record<string, string> = { Property: "ملک", PropertyMedia: "رسانه", City: "شهر", Province: "استان", Area: "منطقه", PropertyType: "نوع ملک", Amenity: "امکانات", PropertyAttributeDefinition: "ویژگی", HomeSlide: "اسلاید", HomeSection: "سکشن", Booking: "رزرو", ViewingRequest: "بازدید" };
export function AuditLog() {
  const [page, setPage] = useState(1); const [q, setQ] = useState("");
  const list = useList<Log>("/audit-log/", { page, search: q || undefined });
  return <><PageHeader title="گزارش تغییرات" subtitle="هر ایجاد، ویرایش و حذف توسط ادمین‌ها ثبت می‌شود. مقادیر حساس (مثل شماره مالک) ثبت نمی‌شوند." />
    <Card><input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="جست‌وجو در گزارش..." aria-label="جست‌وجو" className={`${inputCls} mb-4 md:max-w-xs`} />
      {list.error ? <ErrorBox onRetry={list.reload}>{list.error}</ErrorBox> : list.loading && !list.data ? <Loading /> : !list.data?.results.length ? <Empty>گزارشی ثبت نشده است.</Empty> :
        <ul className="divide-y divide-line/70">{list.data.results.map((l) => { const ch = (l.summary as { changes?: Record<string, unknown> }).changes; return <li key={l.id} className="flex flex-wrap items-start justify-between gap-2 py-3 text-[13px]">
          <div><Badge tone={l.action === "delete" ? "red" : l.action === "create" ? "lime" : "gray"}>{ACTION[l.action] || l.action}</Badge> <b className="ms-1">{ENTITY[l.entity_type] || l.entity_type}</b> {l.entity_label && <>«{l.entity_label}»</>}
            {ch && Object.keys(ch).length > 0 && <div className="mt-1 text-[11px] text-muted">فیلدها: {Object.keys(ch).join("، ")}</div>}</div>
          <div className="text-[11px] text-muted"><span dir="ltr">{l.actor_mobile}</span> · {fmtDate(l.created_at)}</div></li>; })}</ul>}
      {list.data && <Pager count={list.data.count} page={page} onPage={setPage} />}</Card></>;
}

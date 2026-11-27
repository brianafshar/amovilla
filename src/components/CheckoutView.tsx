"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarPlus, Check, CheckCircle2, Clock, CreditCard, MessageCircle, Wallet } from "lucide-react";
import { useApp } from "./Providers";
import { PriceBreakdown, StatusBadge, type Breakdown } from "./Booking";
import { api, errorText } from "@/lib/client";
import { buildIcs, formatDate } from "@/lib/dates";
import { href, imgUrl } from "@/lib/util";
import { fmtMoney, fmtNum } from "@/i18n";

interface Data {
  booking: { code: string; check_in: string; check_out: string; guests: number; nights: number; total: number; status: string; expires_at: number | null; breakdown: Breakdown };
  listing: { id: number; title_fa: string; title_en: string; seed: string; scene: string; city_fa: string; city_en: string };
  unit: { name_fa: string; name_en: string } | null;
  wallet_balance: number;
}

export default function CheckoutView({ code }: { code: string }) {
  const { locale, t, user, userLoaded, openLogin, refreshUser, toast } = useApp();
  const [data, setData] = useState<Data | null>(null);
  const [method, setMethod] = useState<"gateway" | "wallet">("gateway");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [now, setNow] = useState(Date.now());

  const load = async () => { try { setData(await api<Data>(`/api/bookings/${code}`)); } catch (e) { setErr(e instanceof Error && "status" in e && (e as { status: number }).status === 401 ? "login" : errorText(e, t)); } };
  useEffect(() => { if (userLoaded) { if (user) void load(); else setErr("login"); } /* eslint-disable-next-line */ }, [userLoaded, user]);
  useEffect(() => { const h = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(h); }, []);

  async function pay() {
    setBusy(true); setErr("");
    try { await api(`/api/bookings/${code}/pay`, { method: "POST", json: { method } }); await load(); await refreshUser(); }
    catch (e) { const m = errorText(e, t); setErr(m); toast(m, "error"); }
    finally { setBusy(false); }
  }

  const shell = "mx-auto max-w-[1080px] px-3 pb-6 pt-24 sm:px-6 sm:pt-28";
  if (err === "login") return <div className={shell}><div className="card-xl p-12 text-center"><p className="mb-5">{t.account.loginRequired}</p><button className="btn-primary" onClick={() => openLogin()}>{t.nav.login}</button></div></div>;
  if (!data) return <div className={shell}><div className="card-xl p-12 text-center text-muted">{err || t.common.loading}</div></div>;

  const { booking: b, listing: l, unit } = data;
  const title = locale === "fa" ? l.title_fa : l.title_en;
  const left = b.expires_at ? Math.max(0, Math.floor((b.expires_at - now) / 1000)) : 0;
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const payable = b.status === "pending_payment" && left > 0;

  const downloadIcs = () => {
    const ics = buildIcs({ uid: b.code, title: title, start: b.check_in, end: b.check_out, description: `${t.booking.code}: ${b.code}` });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = `${b.code}.ics`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className={shell}>
      <h1 className="mb-5 text-3xl font-semibold">{t.booking.checkout}</h1>
      <ol className="mb-6 flex items-center gap-3 text-sm" aria-label={t.booking.checkout}>
        {([[t.ux.steps.select, "done"], [t.ux.steps.payment, b.status === "confirmed" ? "done" : "current"], [t.ux.steps.done, b.status === "confirmed" ? "current" : "todo"]] as const).map(([label, st], i) => (
          <li key={i} className="flex items-center gap-3" aria-current={st === "current" ? "step" : undefined}>
            <span className={`grid h-8 w-8 place-items-center rounded-full text-xs font-semibold ${st === "done" ? "bg-ink text-white" : st === "current" ? "bg-primary" : "border border-line text-muted"}`}>{st === "done" ? <Check size={15} /> : fmtNum(i + 1, locale)}</span>
            <span className={st === "todo" ? "text-muted" : "font-medium"}>{label}</span>
            {i < 2 && <span className="h-px w-6 bg-line sm:w-12" aria-hidden />}
          </li>
        ))}
      </ol>
      <div className="grid gap-6 md:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {b.status === "confirmed" && (
            <div className="card-xl p-8 md:p-10">
              <div className="text-center"><span className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-primary"><CheckCircle2 size={34} strokeWidth={1.6} /></span>
                <h2 className="text-2xl font-semibold md:text-3xl">{t.booking.paid}</h2><p className="mx-auto mt-2 max-w-md text-muted">{t.booking.paidHint}</p>
                <p className="mt-4 text-sm"><span className="text-muted">{t.booking.code}: </span><span dir="ltr" className="font-mono text-base font-semibold">{b.code}</span></p></div>
              <h3 className="mb-3 mt-8 text-sm font-semibold text-muted">{t.ux.nextSteps}</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <button onClick={downloadIcs} className="flex flex-col items-center gap-2 rounded-lg2 bg-surface-alt px-4 py-5 text-center text-sm font-medium hover:bg-primary-soft"><CalendarPlus size={22} strokeWidth={1.6} />{t.ux.addToCalendar}</button>
                <Link href={href(locale, `/stay/${l.id}#chat`)} className="flex flex-col items-center gap-2 rounded-lg2 bg-surface-alt px-4 py-5 text-center text-sm font-medium hover:bg-primary-soft"><MessageCircle size={22} strokeWidth={1.6} />{t.ux.chatHost}</Link>
                <Link href={href(locale, "/account")} className="flex flex-col items-center gap-2 rounded-lg2 bg-ink px-4 py-5 text-center text-sm font-medium text-white hover:bg-ink-soft"><CheckCircle2 size={22} strokeWidth={1.6} />{t.nav.myBookings}</Link>
              </div>
            </div>
          )}
          {b.status === "pending_host" && <div className="card-xl p-8"><Clock className="mb-3" /><h2 className="text-xl font-semibold">{t.booking.status.pending_host}</h2><p className="mt-2 text-muted">{locale === "fa" ? "درخواست شما برای میزبان ارسال شد. بعد از تایید می‌توانید پرداخت کنید." : "Your request was sent to the host. You can pay once it's approved."}</p></div>}
          {(b.status === "expired" || b.status === "cancelled") && <div className="card-xl p-8"><StatusBadge status={b.status} /></div>}
          {payable && (
            <div className="card-xl p-6 md:p-8">
              <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-semibold">{t.booking.payment}</h2><span className="chip tabular-nums" dir="ltr"><Clock size={14} />{t.booking.expiresIn} {mm}:{ss}</span></div>
              <div className="space-y-3" role="radiogroup">
                {([["gateway", CreditCard, t.booking.payGateway, ""], ["wallet", Wallet, t.booking.payWallet, `${t.booking.walletBalance}: ${fmtMoney(data.wallet_balance, locale)} ${t.units.toman}`]] as const).map(([k, I, label, sub]) => (
                  <label key={k} className={`flex cursor-pointer items-center gap-4 rounded-lg2 border p-4 ${method === k ? "border-ink bg-surface-alt" : "border-line"}`}>
                    <input type="radio" name="m" checked={method === k} onChange={() => setMethod(k)} className="accent-ink" />
                    <I size={22} strokeWidth={1.6} /><div><div className="font-medium">{label}</div>{sub && <div className="text-xs text-muted">{sub}</div>}</div>
                  </label>
                ))}
              </div>
              {method === "gateway" && <p className="mt-3 text-xs text-muted">{t.booking.gatewayNote}</p>}
              {err && err !== "login" && <p className="mt-3 text-sm text-danger" role="alert">{err}</p>}
              <ul className="mt-4 space-y-1 text-xs text-muted">{t.ux.tipPoints.map((x) => <li key={x} className="flex items-center gap-2"><Check size={13} />{x}</li>)}</ul>
              <button className="btn-primary mt-6 w-full !py-4" disabled={busy} onClick={pay}>{t.booking.payNow} · {fmtMoney(b.total, locale)} {t.units.toman}</button>
            </div>
          )}
        </div>
        <aside className="card-xl h-fit p-6">
          <h2 className="mb-4 text-lg font-semibold">{t.booking.summary}</h2>
          <div className="flex gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgUrl(l.seed, l.scene)} alt="" className="h-20 w-20 rounded-md2 object-cover" />
            <div><Link href={href(locale, `/stay/${l.id}`)} className="line-clamp-2 font-medium hover:underline">{title}</Link>{unit && <div className="text-xs text-muted">{locale === "fa" ? unit.name_fa : unit.name_en}</div>}<div className="mt-1 text-xs text-muted">{locale === "fa" ? l.city_fa : l.city_en}</div></div>
          </div>
          <dl className="my-5 space-y-2 border-y border-line py-4 text-[14px]">
            <div className="flex justify-between"><dt className="text-muted">{t.search.checkIn}</dt><dd>{formatDate(b.check_in, locale, { year: "numeric" })}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">{t.search.checkOut}</dt><dd>{formatDate(b.check_out, locale, { year: "numeric" })}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">{t.booking.guests}</dt><dd>{t.booking.guestsLine(b.guests)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">{t.booking.code}</dt><dd dir="ltr" className="font-mono">{b.code}</dd></div>
          </dl>
          <PriceBreakdown b={b.breakdown} />
          <p className="mt-3 text-xs text-muted">{fmtNum(b.nights, locale)} {t.units.night}</p>
        </aside>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, CreditCard, Wallet } from "lucide-react";
import { useApp } from "./Providers";
import { PriceBreakdown, StatusBadge, type Breakdown } from "./Booking";
import { api, ApiError } from "@/lib/client";
import { formatDate } from "@/lib/dates";
import { href, imgUrl } from "@/lib/util";
import { fmtMoney, fmtNum } from "@/i18n";

interface Data {
  booking: { code: string; check_in: string; check_out: string; guests: number; nights: number; total: number; status: string; expires_at: number | null; breakdown: Breakdown };
  listing: { id: number; title_fa: string; title_en: string; seed: string; scene: string; city_fa: string; city_en: string };
  unit: { name_fa: string; name_en: string } | null;
  wallet_balance: number;
}

export default function CheckoutView({ code }: { code: string }) {
  const { locale, t, user, userLoaded, openLogin, refreshUser } = useApp();
  const [data, setData] = useState<Data | null>(null);
  const [method, setMethod] = useState<"gateway" | "wallet">("gateway");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [now, setNow] = useState(Date.now());

  const load = async () => { try { setData(await api<Data>(`/api/bookings/${code}`)); } catch (e) { setErr(e instanceof ApiError && e.status === 401 ? "login" : t.common.error); } };
  useEffect(() => { if (userLoaded) { if (user) void load(); else setErr("login"); } /* eslint-disable-next-line */ }, [userLoaded, user]);
  useEffect(() => { const h = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(h); }, []);

  async function pay() {
    setBusy(true); setErr("");
    try { await api(`/api/bookings/${code}/pay`, { method: "POST", json: { method } }); await load(); await refreshUser(); }
    catch (e) { setErr(e instanceof ApiError && e.code === "insufficient_wallet" ? (locale === "fa" ? "موجودی کیف پول کافی نیست" : "Insufficient wallet balance") : t.common.error); }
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

  return (
    <div className={shell}>
      <h1 className="mb-6 text-3xl font-semibold">{t.booking.checkout}</h1>
      <div className="grid gap-6 md:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          {b.status === "confirmed" && (
            <div className="card-xl p-8 text-center"><CheckCircle2 size={48} className="mx-auto mb-3" strokeWidth={1.5} /><h2 className="text-2xl font-semibold">{t.booking.paid}</h2><p className="mt-2 text-muted">{t.booking.paidHint}</p>
              <Link href={href(locale, "/account")} className="btn-primary mt-6">{t.nav.myBookings}</Link></div>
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

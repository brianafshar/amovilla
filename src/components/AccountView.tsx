"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Clock, Search, Star } from "lucide-react";
import { useApp } from "./Providers";
import { StatusBadge } from "./Booking";
import ListingCard from "./ListingCard";
import type { ListingCardData } from "@/server/listings";
import { api, errorText } from "@/lib/client";
import { formatDate } from "@/lib/dates";
import { refundFraction } from "@/lib/pricing";
import { href, imgUrl } from "@/lib/util";
import { fmtMoney } from "@/i18n";

interface B { expires_at: number | null; code: string; lid: number; title_fa: string; title_en: string; seed: string; scene: string; city_fa: string; city_en: string; check_in: string; check_out: string; guests: number; total: number; status: string; cancellation_policy: string; reviewed: boolean; refund_amount: number }

function ReviewForm({ code, done }: { code: string; done: () => void }) {
  const { t, toast } = useApp();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="mt-4 rounded-lg2 bg-surface-alt p-4">
      <div className="mb-2 text-sm font-medium">{t.booking.ratingLabel}</div>
      <div className="mb-3 flex gap-1" role="radiogroup" aria-label={t.booking.ratingLabel}>{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={n === rating} aria-label={String(n)} className="grid h-11 w-11 place-items-center" onClick={() => setRating(n)}><Star size={26} className={n <= rating ? "fill-star text-star" : "text-line"} /></button>)}</div>
      <textarea className="w-full rounded-lg2 border border-line bg-white p-3 text-sm outline-none focus:border-ink" rows={3} maxLength={1500} placeholder={t.booking.commentLabel} value={comment} onChange={(e) => setComment(e.target.value)} />
      <button className="btn-dark mt-3 !py-2.5" disabled={busy} onClick={async () => { setBusy(true); try { await api("/api/reviews", { method: "POST", json: { code, rating, comment } }); toast(t.ux.toast.reviewSent); done(); } catch (e) { toast(errorText(e, t), "error"); } finally { setBusy(false); } }}>{t.booking.writeReview}</button>
    </div>
  );
}

export default function AccountView() {
  const { t, locale, user, userLoaded, openLogin, favorites, refreshUser, confirm, toast } = useApp();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const h = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(h); }, []);
  const sp = useSearchParams(); const router = useRouter();
  const tab = sp.get("tab") ?? "bookings";
  const [bookings, setBookings] = useState<B[] | null>(null);
  const [favs, setFavs] = useState<ListingCardData[]>([]);
  const [reviewing, setReviewing] = useState<string | null>(null);

  const load = () => api<{ bookings: B[] }>("/api/bookings").then((r) => setBookings(r.bookings)).catch(() => setBookings([]));
  useEffect(() => { if (user) void load(); }, [user]);
  useEffect(() => {
    if (tab !== "favorites" || !user) return;
    const ids = [...favorites];
    if (!ids.length) { setFavs([]); return; }
    api<{ items: ListingCardData[] }>(`/api/listings?ids=${ids.join(",")}&pageSize=48`).then((r) => setFavs(r.items)).catch(() => {});
  }, [tab, favorites, user]);

  const shell = "mx-auto max-w-[1080px] px-3 pb-6 pt-24 sm:px-6 sm:pt-28";
  if (userLoaded && !user) return <div className={shell}><div className="card-xl p-12 text-center"><p className="mb-5">{t.account.loginRequired}</p><button className="btn-primary" onClick={() => openLogin()}>{t.nav.login}</button></div></div>;
  if (!user) return <div className={shell} />;

  async function cancel(b: B) {
    const est = b.status === "confirmed" ? Math.round(b.total * refundFraction(b.cancellation_policy, b.check_in)) : 0;
    const body = b.status === "confirmed" ? (est > 0 ? t.booking.refund(fmtMoney(est, locale)) : t.ux.noRefund) : undefined;
    const yes = await confirm({ title: t.ux.confirmCancelTitle, body, confirmLabel: t.ux.confirmCancel, cancelLabel: t.ux.keepBooking, danger: true });
    if (!yes) return;
    try { await api(`/api/bookings/${b.code}/cancel`, { method: "POST" }); toast(t.ux.toast.cancelled); }
    catch (e) { toast(errorText(e, t), "error"); }
    await load(); await refreshUser();
  }
  const tabs: [string, string][] = [["bookings", t.account.myBookings], ["favorites", t.account.favorites], ["wallet", t.account.wallet]];

  return (
    <div className={shell}>
      <h1 className="mb-6 text-3xl font-semibold">{t.account.title}</h1>
      <div className="mb-6 flex gap-2 overflow-x-auto" role="tablist">
        {tabs.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => router.push(href(locale, `/account?tab=${k}`))} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium ${tab === k ? "bg-ink text-white" : "bg-surface hover:bg-line"}`}>{label}</button>)}
      </div>

      {tab === "bookings" && (
        <div className="space-y-4">
          {!bookings && <div className="card-xl h-40 animate-pulse" aria-busy="true" />}
          {bookings && bookings.length === 0 && <div className="card-xl p-12 text-center"><p className="mb-5 text-muted">{t.ux.emptyBookings}</p><Link href={href(locale, "/search")} className="btn-primary"><Search size={16} />{t.ux.browseStays}</Link></div>}
          {bookings?.map((b) => (
            <article key={b.code} className="card-xl p-5 md:p-6">
              <div className="flex flex-col gap-5 sm:flex-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imgUrl(b.seed, b.scene)} alt="" className="h-36 w-full rounded-lg2 object-cover sm:h-32 sm:w-44" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2"><Link href={href(locale, `/stay/${b.lid}`)} className="max-w-md text-[17px] font-semibold hover:underline">{locale === "fa" ? b.title_fa : b.title_en}</Link><StatusBadge status={b.status} /></div>
                  <p className="mt-1 text-sm text-muted">{locale === "fa" ? b.city_fa : b.city_en} · {formatDate(b.check_in, locale)} – {formatDate(b.check_out, locale)} · {t.booking.guestsLine(b.guests)}</p>
                  {b.status === "pending_payment" && b.expires_at && b.expires_at > now && (
                    <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-primary-soft px-3 py-1.5 text-sm" role="timer"><Clock size={14} />{t.ux.countdownLeft}: <span dir="ltr" className="tabular-nums font-semibold">{String(Math.floor((b.expires_at - now) / 60000)).padStart(2, "0")}:{String(Math.floor(((b.expires_at - now) % 60000) / 1000)).padStart(2, "0")}</span></p>
                  )}
                  <p className="mt-1 text-sm"><span className="text-muted">{t.booking.code}: </span><span dir="ltr" className="font-mono">{b.code}</span></p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-lg font-semibold">{fmtMoney(b.total, locale)} <span className="text-sm font-normal text-muted">{t.units.toman}</span></span>
                    <div className="flex gap-2">
                      {b.status === "pending_payment" && <Link className="btn-primary !py-2.5" href={href(locale, `/checkout/${b.code}`)}>{t.ux.continuePayment}</Link>}
                      {["pending_host", "pending_payment", "confirmed"].includes(b.status) && <button className="btn-outline !py-2.5" onClick={() => cancel(b)}>{t.booking.cancel}</button>}
                      {b.status === "completed" && !b.reviewed && <button className="btn-dark !py-2.5" onClick={() => setReviewing(reviewing === b.code ? null : b.code)}>{t.booking.writeReview}</button>}
                    </div>
                  </div>
                  {b.status === "cancelled" && b.refund_amount > 0 && <p className="mt-2 text-sm text-muted">{t.booking.refund(fmtMoney(b.refund_amount, locale))}</p>}
                </div>
              </div>
              {reviewing === b.code && <ReviewForm code={b.code} done={() => { setReviewing(null); void load(); }} />}
            </article>
          ))}
        </div>
      )}
      {tab === "favorites" && (favs.length === 0 ? <div className="card-xl p-12 text-center"><p className="mb-5 text-muted">{t.ux.emptyFavorites}</p><Link href={href(locale, "/search")} className="btn-primary"><Search size={16} />{t.ux.browseStays}</Link></div> : <div className="grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">{favs.map((l) => <ListingCard key={l.id} l={l} className="!w-full" />)}</div>)}
      {tab === "wallet" && <div className="card-xl p-8"><div className="text-sm text-muted">{t.booking.walletBalance}</div><div className="mt-2 text-4xl font-semibold">{fmtMoney(user.wallet_balance, locale)} <span className="text-lg font-normal text-muted">{t.units.toman}</span></div></div>}
    </div>
  );
}

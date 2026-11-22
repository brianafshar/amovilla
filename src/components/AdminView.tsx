"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "./Providers";
import { api } from "@/lib/client";
import { href } from "@/lib/util";
import { fmtMoney, fmtNum } from "@/i18n";

interface P { id: number; title_fa: string; title_en: string; city_fa: string; city_en: string; host_name: string | null; base_price: number }

export default function AdminView() {
  const { t, locale, user, userLoaded, openLogin } = useApp();
  const [stats, setStats] = useState<{ users: number; listings: number; pending: number; bookings: number } | null>(null);
  const [pending, setPending] = useState<P[]>([]);
  const load = useCallback(async () => {
    const [s, p] = await Promise.all([api<typeof stats>("/api/admin/stats"), api<{ listings: P[] }>("/api/admin/listings?status=pending")]);
    setStats(s); setPending(p.listings);
  }, []);
  useEffect(() => { if (user?.role === "admin") void load(); }, [user, load]);
  const shell = "mx-auto max-w-[1080px] px-3 pb-6 pt-24 sm:px-6 sm:pt-28";
  if (!userLoaded) return <div className={shell} />;
  if (!user) return <div className={shell}><div className="card-xl p-12 text-center"><button className="btn-primary" onClick={() => openLogin()}>{t.nav.login}</button></div></div>;
  if (user.role !== "admin") return <div className={shell}><div className="card-xl p-12 text-center text-muted">{t.admin.forbidden}</div></div>;
  const decide = async (id: number, status: "approved" | "rejected") => { await api(`/api/admin/listings/${id}`, { method: "POST", json: { status } }); await load(); };
  return (
    <div className={shell}>
      <h1 className="mb-6 text-3xl font-semibold">{t.admin.title}</h1>
      {stats && <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">{([[t.admin.users, stats.users], [t.admin.listings, stats.listings], [t.admin.pending, stats.pending], [t.admin.bookings, stats.bookings]] as const).map(([l, v]) => <div key={l} className="card-xl p-5"><div className="text-3xl font-semibold">{fmtNum(v, locale)}</div><div className="mt-1 text-sm text-muted">{l}</div></div>)}</div>}
      <h2 className="mb-3 text-xl font-semibold">{t.admin.pending}</h2>
      <div className="space-y-3">
        {pending.length === 0 && <div className="card-xl p-10 text-center text-muted">{t.admin.none}</div>}
        {pending.map((l) => (
          <div key={l.id} className="card-xl flex flex-wrap items-center justify-between gap-4 p-5">
            <div><Link className="font-medium hover:underline" href={href(locale, `/stay/${l.id}`)}>{locale === "fa" ? l.title_fa : l.title_en}</Link><div className="text-sm text-muted">{locale === "fa" ? l.city_fa : l.city_en} · {l.host_name} · {fmtMoney(l.base_price, locale)} {t.units.toman}</div></div>
            <div className="flex gap-2"><button className="btn-primary !py-2.5" onClick={() => decide(l.id, "approved")}>{t.admin.approve}</button><button className="btn-outline !py-2.5" onClick={() => decide(l.id, "rejected")}>{t.admin.reject}</button></div>
          </div>
        ))}
      </div>
    </div>
  );
}

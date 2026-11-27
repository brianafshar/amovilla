"use client";

import { useEffect, useState } from "react";
import { useApp } from "./Providers";
import Rail from "./Rail";
import ListingCard from "./ListingCard";
import type { ListingCardData } from "@/server/listings";
import { api } from "@/lib/client";

const KEY = "amv_recent_stays";
const read = (): number[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]").filter((n: unknown) => Number.isInteger(n)); } catch { return []; } };

/** Mount on a stay page: remembers it so users can recognise and return to it (recognition over recall). */
export function RecentTracker({ id }: { id: number }) {
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify([id, ...read().filter((x) => x !== id)].slice(0, 10))); } catch { /* storage unavailable */ } }, [id]);
  return null;
}

export function RecentRail() {
  const { t } = useApp();
  const [items, setItems] = useState<ListingCardData[]>([]);
  useEffect(() => {
    const ids = read();
    if (!ids.length) return;
    api<{ items: ListingCardData[] }>(`/api/listings?ids=${ids.join(",")}&pageSize=12`).then((r) => {
      const byId = new Map(r.items.map((l) => [l.id, l]));
      setItems(ids.map((i) => byId.get(i)).filter(Boolean) as ListingCardData[]);
    }).catch(() => {});
  }, []);
  if (!items.length) return null;
  return (
    <section className="card-xl p-6 md:p-10" aria-labelledby="sec-recent">
      <h2 id="sec-recent" className="text-2xl font-semibold leading-tight md:text-[38px]">{t.ux.recentTitle}</h2>
      <p className="mb-7 mt-2 text-[14px] text-muted md:text-[15px]">{t.ux.recentSub}</p>
      <Rail>{items.map((l) => <ListingCard key={l.id} l={l} />)}</Rail>
    </section>
  );
}

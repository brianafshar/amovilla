"use client";

import Link from "next/link";
import { useApp } from "./Providers";
import { href } from "@/lib/util";

const STORES = ["Google Play", "Bazaar", "Myket", "SibApp", "Sibche", "Sib Irani"];
const SOCIAL = [["Instagram", "IG"], ["X", "X"], ["LinkedIn", "in"]];

export default function Footer() {
  const { t, locale } = useApp();
  const f = t.footer;
  const col = (title: string, links: string[], to?: (i: number) => string) => (
    <div>
      <h4 className="mb-4 text-[15px] font-semibold">{title}</h4>
      <ul className="space-y-2.5 text-[14px] text-muted">
        {links.map((l, i) => <li key={l}><Link href={to?.(i) ?? href(locale, "/soon/info")} className="hover:text-ink">{l}</Link></li>)}
      </ul>
    </div>
  );
  return (
    <footer className="mx-auto mt-6 max-w-[1280px] px-3 pb-10 sm:px-6">
      <div className="card-xl p-8 md:p-12">
        <div className="grid gap-10 md:grid-cols-4">
          {col(f.bookingCol, f.bookingLinks)}
          {col(f.supportCol, f.supportLinks)}
          {col(f.aboutCol, f.aboutLinks, (i) => (i === 0 ? href(locale, "/host") : href(locale, "/soon/info")))}
          <div>
            <div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-[12px] bg-ink text-sm font-bold text-white">R</span><span className="font-semibold">{t.brand}</span></div>
            <p className="mt-4 text-[14px] leading-7 text-muted">{f.support247}</p>
            <div className="mt-4 flex gap-2">
              {SOCIAL.map(([n, s]) => <a key={n} href="#" aria-label={n} className="grid h-10 w-10 place-items-center rounded-full border border-line text-[13px] font-semibold hover:bg-ink hover:text-white">{s}</a>)}
            </div>
          </div>
        </div>
        <div className="mt-10 border-t border-line pt-8">
          <div className="mb-3 text-sm font-semibold">{f.downloadApp}</div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
            {STORES.map((s) => <span key={s} className="chip shrink-0 !px-4 !py-2.5">{s}</span>)}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-[13px] text-muted">
            <div className="space-y-1"><div>{f.phone}</div><div>{f.email}</div></div>
            <div className="flex flex-wrap gap-2">{f.trust.map((x) => <span key={x} className="rounded-md2 border border-dashed border-line px-3 py-2 text-xs">{x}</span>)}</div>
          </div>
          <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted"><span>© {f.copyright}</span><Link href={href(locale, "/credits")} className="underline underline-offset-4 hover:text-ink">{t.ux.creditsLink}</Link></p>
        </div>
      </div>
    </footer>
  );
}

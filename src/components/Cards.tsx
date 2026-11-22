"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useApp } from "./Providers";
import { href, imgUrl, qs } from "@/lib/util";
import { fmtMoney, fmtNum } from "@/i18n";

export function CityCard({ c }: { c: { slug: string; name_fa: string; name_en: string; province_fa: string; province_en: string; kind: string; count: number } }) {
  const { locale, t } = useApp();
  const name = locale === "fa" ? c.name_fa : c.name_en;
  return (
    <Link href={href(locale, `/city/${c.slug}`)} className="group relative block aspect-[4/5] w-[200px] shrink-0 snap-start overflow-hidden rounded-lg2 sm:w-[224px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imgUrl("city-" + c.slug, c.kind)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[400ms] group-hover:scale-[1.05]" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
      <div className="absolute inset-x-4 bottom-4 text-white">
        <div className="text-[17px] font-semibold leading-tight">{t.card.stayIn(name)}</div>
        <div className="mt-1 text-xs text-white/80">{locale === "fa" ? c.province_fa : c.province_en} · {fmtNum(c.count, locale)} {t.search.stays}</div>
      </div>
      <span className="absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white text-ink group-hover:bg-primary"><ArrowUpRight size={16} className="flip-rtl" /></span>
    </Link>
  );
}

export function BrandCard({ b }: { b: { slug: string; brand_fa: string; brand_en: string; city_fa: string; city_en: string; seed: string; scene: string; count: number; min_price: number } }) {
  const { locale, t } = useApp();
  return (
    <Link href={href(locale, `/search${qs({ brand: b.slug })}`)} className="group block w-[272px] shrink-0 snap-start sm:w-[292px]">
      <div className="relative aspect-[4/3] overflow-hidden rounded-lg2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imgUrl(b.seed, b.scene)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[400ms] group-hover:scale-[1.04]" />
        <span className="absolute start-3 top-3 rounded-full bg-primary px-3 py-1.5 text-[12.5px] font-semibold">{t.card.from} {fmtMoney(b.min_price, locale)} {t.units.toman}</span>
        <span className="absolute bottom-3 end-3 grid h-10 w-10 place-items-center rounded-full bg-white group-hover:bg-primary"><ArrowUpRight size={18} className="flip-rtl" /></span>
      </div>
      <h3 className="mt-3.5 px-1 text-[16px] font-semibold">{locale === "fa" ? b.brand_fa : b.brand_en}</h3>
      <p className="px-1 text-[13px] text-muted">{locale === "fa" ? b.city_fa : b.city_en} · {fmtNum(b.count, locale)} {t.search.stays}</p>
    </Link>
  );
}

export function CityChip({ c }: { c: { slug: string; name_fa: string; name_en: string } }) {
  const { locale, t } = useApp();
  return <Link href={href(locale, `/city/${c.slug}`)} className="chip transition-colors hover:border-ink hover:text-ink">{t.card.stayIn(locale === "fa" ? c.name_fa : c.name_en)}</Link>;
}

"use client";

import Link from "next/link";
import { ArrowUpRight, Heart, Star } from "lucide-react";
import { useApp } from "./Providers";
import type { ListingCardData } from "@/server/listings";
import { href, imgUrl } from "@/lib/util";
import { fmtMoney, fmtNum } from "@/i18n";

export default function ListingCard({ l, className = "", priority }: { l: ListingCardData; className?: string; priority?: boolean }) {
  const { locale, t, favorites, toggleFavorite } = useApp();
  const fav = favorites.has(l.id);
  const title = locale === "fa" ? l.title_fa : l.title_en;
  const city = locale === "fa" ? l.city_fa : l.city_en;
  const province = locale === "fa" ? l.province_fa : l.province_en;
  const final = Math.round((l.base_price * (100 - l.discount_percent)) / 100);
  const shown = l.avg_night ?? final;
  const isComplex = l.type === "complex";
  const sub = isComplex ? t.card.complexCapacity(l.units_count, l.unit_capacity, l.units_count * l.unit_capacity) : `${t.card.province} ${province}، ${city} · ${t.card.rooms(l.rooms)}`;

  return (
    <article className={`group relative w-[272px] shrink-0 snap-start sm:w-[292px] ${className}`}>
      <Link href={href(locale, `/stay/${l.id}`)} className="block" aria-label={title}>
        <div className="relative aspect-[3/4] overflow-hidden rounded-lg2 bg-surface-alt">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imgUrl(l.seed, l.scene)} alt="" loading={priority ? "eager" : "lazy"} className="h-full w-full object-cover transition-transform duration-[400ms] ease-out group-hover:scale-[1.04]" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/30 to-transparent" />
          <span className="absolute start-3 top-3 rounded-full bg-primary px-3 py-1.5 text-[12.5px] font-semibold">
            {fmtMoney(shown, locale)} {t.units.toman}
          </span>
          <span className="absolute bottom-3 end-3 grid h-10 w-10 place-items-center rounded-full bg-white text-ink transition-colors group-hover:bg-primary">
            <ArrowUpRight size={18} className="flip-rtl" />
          </span>
          <div className="absolute bottom-3 start-3 flex gap-1.5">
            {l.instant_book && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium backdrop-blur">{t.card.instant}</span>}
          </div>
        </div>
        <div className="px-1 pt-3.5">
          <div className="flex items-center gap-1.5 text-[13px]">
            {l.review_count > 0 ? (
              <><Star size={14} className="fill-star text-star" /><span className="font-semibold">{fmtNum(l.rating_avg, locale)}</span><span className="text-muted">({fmtNum(l.review_count, locale)})</span></>
            ) : <span className="text-muted">{t.card.noReviews}</span>}
          </div>
          <h3 className="mt-1 line-clamp-2 min-h-[2.8em] text-[16px] font-semibold leading-snug">{title}</h3>
          <p className="mt-1 line-clamp-1 text-[13px] text-muted">{sub}</p>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px]">
            {l.nights && l.total ? (
              <span><span className="text-[15px] font-semibold">{fmtMoney(l.total, locale)}</span> <span className="text-muted">{t.units.toman} · {t.card.totalFor(l.nights)}</span></span>
            ) : (
              <>
                {l.discount_percent > 0 && (
                  <>
                    <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">{locale === "fa" ? "٪" : ""}{fmtNum(l.discount_percent, locale)}{locale === "en" ? "%" : ""}</span>
                    <span className="text-muted line-through">{fmtMoney(l.base_price, locale)}</span>
                  </>
                )}
                <span><span className="text-[15px] font-semibold">{fmtMoney(final, locale)}</span> <span className="text-muted">{t.units.toman} {t.card.perNight}</span></span>
              </>
            )}
          </div>
        </div>
      </Link>
      <button
        type="button" onClick={() => toggleFavorite(l.id)} aria-pressed={fav} aria-label={fav ? t.card.unfavorite : t.card.favorite}
        className="absolute end-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-white/90 backdrop-blur transition-transform hover:scale-105"
      >
        <Heart size={17} className={fav ? "fill-danger text-danger" : "text-ink"} />
      </button>
    </article>
  );
}

import Link from "next/link";
import { getDict, pick, fmtNum, type Locale } from "@/i18n";
import { getCity, searchListings } from "@/server/listings";
import { parseSearchParams } from "@/server/params";
import ListingCard from "./ListingCard";
import SearchFilters, { SortSelect } from "./SearchFilters";
import { formatDate } from "@/lib/dates";
import { href, qs } from "@/lib/util";

const PAGE = 12;

/** Shared by /search and /city/[slug] (city pages are SEO landing pages). */
export default function SearchView({ locale, searchParams, fixedCity }: { locale: Locale; searchParams: Record<string, string | string[] | undefined>; fixedCity?: string }) {
  const t = getDict(locale);
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams)) if (typeof v === "string") sp.set(k, v);
  if (fixedCity) sp.set("city", fixedCity);
  const params = parseSearchParams(sp);
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const res = searchListings({ ...params, page: 1, pageSize: PAGE * page });
  const city = params.city ? getCity(params.city) : null;
  const cityName = city ? pick(city as unknown as Record<string, unknown>, "name", locale) : null;
  const title = cityName ? t.filters.inCity(cityName) : params.q ? `“${params.q}”` : params.brand || params.tag ? t.filters.allStays : t.filters.allStays;
  const hasMore = res.total > res.items.length;
  const next = new URLSearchParams(sp); next.set("page", String(page + 1));
  const basePath = fixedCity ? `/city/${fixedCity}` : "/search";

  return (
    <div className="mx-auto max-w-[1280px] px-3 pb-6 pt-24 sm:px-6 sm:pt-28">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[14px] text-muted">
            <span>{t.filters.results(res.total)}</span>
            {params.checkIn && params.checkOut && <span className="chip">{formatDate(params.checkIn, locale)} – {formatDate(params.checkOut, locale)}</span>}
            {params.guests && <span className="chip">{t.search.guestsValue(params.guests)}</span>}
            {params.fair && <span className="chip">{t.card.fair}</span>}
          </p>
          {city && <p className="mt-3 max-w-[70ch] text-[14px] leading-7 text-muted">{locale === "fa" ? `اجاره ویلا، کلبه، سوئیت و آپارتمان در ${cityName}، ${city.province_fa}؛ با قیمت شفاف، رزرو آنی و چت مستقیم با میزبان.` : `Book villas, cottages, suites and apartments in ${cityName}, ${city.province_en}, with transparent prices, instant booking and direct host chat.`}</p>}
        </div>
        <SortSelect />
      </div>
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="lg:row-span-1"><SearchFilters fixedParams={fixedCity ? { city: fixedCity } : undefined} /></div>
        <div>
          {res.items.length === 0 ? (
            <div className="card-xl p-14 text-center"><h2 className="text-xl font-semibold">{t.filters.noResults}</h2><p className="mt-2 text-muted">{t.filters.noResultsHint}</p>
              <Link href={href(locale, basePath + qs({ city: fixedCity ? undefined : params.city }))} className="btn-primary mt-6">{t.filters.reset}</Link></div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-x-5 gap-y-9 sm:grid-cols-2 xl:grid-cols-3">{res.items.map((l) => <ListingCard key={l.id} l={l} className="!w-full" />)}</div>
              {hasMore && <div className="mt-10 text-center"><Link scroll={false} href={`${href(locale, basePath)}?${next}`} className="btn-dark">{t.filters.loadMore} · {fmtNum(res.total - res.items.length, locale)}</Link></div>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import { getDict, isLocale, pick, fmtNum, type Locale } from "@/i18n";
import { getCategories, getCities, getHomeSections, type HomeSection } from "@/server/listings";
import { getDb } from "@/server/db";
import SearchBar from "@/components/SearchBar";
import Rail from "@/components/Rail";
import ListingCard from "@/components/ListingCard";
import { BrandCard, CityCard, CityChip } from "@/components/Cards";
import { CATEGORY_ICON } from "@/components/Icons";
import DiamondFrame from "@/components/DiamondFrame";
import { Newsletter, SeoText } from "@/components/HomeClient";
import { RecentRail } from "@/components/Recent";
import { href, imgUrl } from "@/lib/util";

export const dynamic = "force-dynamic";

function Section({ s, locale, seeAll }: { s: HomeSection; locale: Locale; seeAll: string }) {
  const warm = s.theme === "warm";
  const row = s as unknown as Record<string, unknown>;
  return (
    <section className={`rounded-xl2 p-6 md:p-10 ${warm ? "bg-primary-soft" : "bg-surface"}`} aria-labelledby={`sec-${s.slug}`}>
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          <h2 id={`sec-${s.slug}`} className="text-2xl font-semibold leading-tight md:text-[38px]">{pick(row, "title", locale)}</h2>
          <p className="mt-2 text-[14px] text-muted md:text-[15px]">{pick(row, "subtitle", locale)}</p>
        </div>
        {s.see_all_href && (
          <Link href={href(locale, s.see_all_href)} className="btn-outline hidden shrink-0 !py-2.5 sm:inline-flex">
            {seeAll}{locale === "fa" ? <ArrowRight size={16} className="rotate-180" /> : <ArrowRight size={16} />}
          </Link>
        )}
      </div>
      {s.kind === "listings" && <Rail>{s.listings!.map((l, i) => <ListingCard key={l.id} l={l} priority={i < 2} />)}</Rail>}
      {s.kind === "cities" && <Rail>{s.cities!.map((c) => <CityCard key={c.slug} c={c} />)}</Rail>}
      {s.kind === "brands" && <Rail>{s.brands!.map((b) => <BrandCard key={b.slug} b={b} />)}</Rail>}
      {s.kind === "chips" && <div className="flex flex-wrap gap-2.5">{s.cities!.map((c) => <CityChip key={c.slug} c={c} />)}</div>}
    </section>
  );
}

export default function Home({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale;
  const t = getDict(locale);
  const categories = getCategories();
  const sections = getHomeSections().filter((s) => (s.listings ?? s.cities ?? s.brands)?.length);
  const cities = getCities();
  const active = (getDb().prepare("SELECT COUNT(*) c FROM listings WHERE status='approved'").get() as { c: number }).c;
  const wrap = "mx-auto max-w-[1280px] px-3 sm:px-6";

  return (
    <>
      {/* HERO */}
      <div className={`${wrap} pt-3 sm:pt-4`}>
        <section className="relative">
          <div className="absolute inset-0 overflow-hidden rounded-xl2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imgUrl("hero-north", "forest")} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
          </div>
          <div className="relative flex min-h-[640px] flex-col justify-end gap-6 px-5 pb-6 pt-28 text-white md:min-h-[720px] md:px-10 md:pb-10">
            <div className="max-w-3xl">
              <p className="text-[14px] text-white/90">{t.hero.tagline}</p>
              <h1 className="mt-3 text-[34px] font-medium leading-[1.25] md:text-[60px] md:leading-[1.15]">{t.hero.title}</h1>
              <Link href={href(locale, "/soon/credit")} className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-[13px] font-medium text-ink hover:bg-primary-hover">
                {t.hero.promo}<ArrowUpRight size={15} className="flip-rtl" />
              </Link>
            </div>
            <div className="flex flex-col gap-4 text-ink md:flex-row md:items-end md:justify-between">
              <SearchBar className="md:max-w-[960px]" />
              <div className="hidden shrink-0 rounded-lg2 bg-white/90 px-5 py-3 text-sm backdrop-blur md:block">
                <div className="text-2xl font-semibold">{fmtNum(active, locale)}</div>{t.home.dealsCount}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className={`${wrap} mt-5 space-y-5`}>
        {/* CATEGORIES */}
        <section className="card-xl p-5 md:p-8" aria-label={t.categories.all}>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {categories.map((c) => {
              const Icon = CATEGORY_ICON[c.icon];
              const badge = locale === "fa" ? c.badge_fa : c.badge_en;
              return (
                <Link key={c.id} href={href(locale, c.href)} className="group relative flex flex-col items-center gap-2.5 rounded-lg2 bg-surface-alt px-2 py-5 text-center transition-colors hover:bg-primary-soft">
                  {badge && <span className="absolute end-2 top-2 rounded-full bg-ink px-2 py-0.5 text-[10px] font-medium text-white">{badge}</span>}
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-white transition-colors group-hover:bg-primary">{Icon && <Icon size={22} strokeWidth={1.6} />}</span>
                  <span className="text-[13px] font-medium">{pick(c as unknown as Record<string, unknown>, "title", locale)}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <RecentRail />

        {/* COLLECTIONS (admin-managed in DB; same order as jabama.com) */}
        {sections.slice(0, 4).map((s) => <Section key={s.slug} s={s} locale={locale} seeAll={t.sections.seeAll} />)}

        {/* HOW IT WORKS: a real sequence, so numbering is meaningful */}
        <section className="card-xl overflow-hidden p-6 md:p-12">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold md:text-[38px] md:leading-tight">{t.home.howTitle}</h2>
              <ol className="mt-8 space-y-6">
                {t.home.steps.map((s, i) => (
                  <li key={i} className="flex gap-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink/20 text-sm font-semibold">{fmtNum(i + 1, locale)}</span>
                    <div><h3 className="font-semibold">{s.t}</h3><p className="mt-1 text-[14px] leading-7 text-muted">{s.d}</p></div>
                  </li>
                ))}
              </ol>
            </div>
            <DiamondFrame seed="how-it-works" scene="villa" caption={t.hero.tagline} />
          </div>
        </section>

        {sections.slice(4, 9).map((s) => <Section key={s.slug} s={s} locale={locale} seeAll={t.sections.seeAll} />)}

        {/* HOST CTA */}
        <section className="card-xl overflow-hidden p-6 md:p-12">
          <div className="grid items-center gap-12 md:grid-cols-2">
            <DiamondFrame seed="host-cta" scene="forest" className="md:order-2" />
            <div>
              <h2 className="text-2xl font-semibold md:text-[38px] md:leading-tight">{t.home.hostTitle}</h2>
              <p className="mt-4 max-w-md text-[15px] leading-8 text-muted">{t.home.hostText}</p>
              <Link href={href(locale, "/host")} className="btn-primary mt-7">{t.nav.becomeHost}<ArrowUpRight size={16} className="flip-rtl" /></Link>
            </div>
          </div>
        </section>

        {sections.slice(9).map((s) => <Section key={s.slug} s={s} locale={locale} seeAll={t.sections.seeAll} />)}

        {/* APP CTA */}
        <section className="relative overflow-hidden rounded-xl2 bg-ink p-8 text-white md:p-14">
          <div className="grid items-center gap-10 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-semibold md:text-[38px] md:leading-tight">{t.home.appTitle}</h2>
              <p className="mt-4 max-w-md text-[15px] leading-8 text-white/70">{t.home.appText}</p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                {["Google Play", "Bazaar", "Myket"].map((s) => <Link key={s} href={href(locale, "/soon/app")} className="rounded-full bg-white px-5 py-3 text-[14px] font-medium text-ink hover:bg-primary">{s}</Link>)}
              </div>
            </div>
            <div className="mx-auto flex h-[300px] items-end gap-4" aria-hidden>
              {[0, 1].map((i) => (
                <div key={i} className={`w-[150px] overflow-hidden rounded-[28px] border-[6px] border-white/15 bg-surface-alt ${i ? "h-[270px]" : "h-[300px]"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imgUrl(i ? "app-b" : "app-a", i ? "sea" : "villa")} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SEO + link cloud */}
        <section className="card-xl p-6 md:p-10"><SeoText /></section>
        <section className="card-xl p-6 md:p-10">
          <h2 className="mb-5 text-xl font-semibold md:text-2xl">{t.home.cloudTitle}</h2>
          <div className="flex flex-wrap gap-2.5">{cities.map((c) => <CityChip key={c.slug} c={c} />)}</div>
        </section>
        <section className="card-xl p-6 md:px-10 md:py-8"><Newsletter /></section>
      </div>
    </>
  );
}

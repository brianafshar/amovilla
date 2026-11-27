import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BedDouble, Ruler, Star, Users, MapPin, ShieldCheck } from "lucide-react";
import { getDict, isLocale, pick, fmtMoney, fmtNum } from "@/i18n";
import { getListingDetail, similarListings } from "@/server/listings";
import { getUser } from "@/server/auth";
import StayBooking from "@/components/StayBooking";
import { HostChat, StayActions } from "@/components/StayExtras";
import { AMENITY_ICON } from "@/components/Icons";
import Rail from "@/components/Rail";
import { RecentTracker } from "@/components/Recent";
import ListingCard from "@/components/ListingCard";
import { GALLERY_SCENES, href, imgUrl } from "@/lib/util";
import { formatDate } from "@/lib/dates";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { locale: string; id: string } }): Metadata {
  const l = getListingDetail(Number(params.id));
  if (!l || !isLocale(params.locale)) return {};
  return { title: pick(l as unknown as Record<string, unknown>, "title", params.locale), description: pick(l as unknown as Record<string, unknown>, "description", params.locale).slice(0, 160) };
}

export default async function StayPage({ params, searchParams }: { params: { locale: string; id: string }; searchParams: Record<string, string | undefined> }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale;
  const t = getDict(locale);
  const l = getListingDetail(Number(params.id));
  if (!l) notFound();
  const user = await getUser();
  if (l.status !== "approved" && (!user || (user.id !== l.host_id && user.role !== "admin"))) notFound();

  const row = l as unknown as Record<string, unknown>;
  const title = pick(row, "title", locale);
  const city = pick({ name_fa: l.city_fa, name_en: l.city_en }, "name", locale);
  const province = pick({ p_fa: l.province_fa, p_en: l.province_en }, "p", locale);
  const scenes = GALLERY_SCENES[l.scene] ?? GALLERY_SCENES.villa;
  const policyText = l.cancellation_policy === "flexible" ? t.stay.cancelFlex : l.cancellation_policy === "strict" ? t.stay.cancelStrict : t.stay.cancelMod;
  const similar = similarListings(l);
  const final = Math.round((l.base_price * (100 - l.discount_percent)) / 100);
  const isOwner = user?.id === l.host_id;
  const guestsParam = searchParams.guests ? Number(searchParams.guests) : undefined;

  const spec = (Icon: typeof Users, label: string, value: string) => (
    <div className="flex items-center gap-3 rounded-lg2 bg-surface-alt px-5 py-4">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-white"><Icon size={20} strokeWidth={1.6} /></span>
      <div><div className="text-[12px] text-muted">{label}</div><div className="text-[15px] font-semibold">{value}</div></div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1280px] px-3 pb-28 pt-24 sm:px-6 sm:pt-28 lg:pb-6">
      {l.status === "approved" && <RecentTracker id={l.id} />}
      {l.status !== "approved" && <div className="mb-4 rounded-lg2 bg-primary-soft px-5 py-3 text-sm">{t.stay.pending}</div>}

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[13px] text-muted"><Link className="hover:text-ink" href={href(locale, `/city/${l.city_slug}`)}>{t.card.stayIn(city)}</Link> · {t.types[l.type as keyof typeof t.types]}</p>
          <h1 className="mt-1 max-w-3xl text-2xl font-semibold leading-snug md:text-[34px]">{title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px]">
            {l.review_count > 0 ? <span className="flex items-center gap-1.5"><Star size={15} className="fill-star text-star" /><b>{fmtNum(l.rating_avg, locale)}</b><a href="#reviews" className="text-muted underline underline-offset-4">{t.stay.reviewsCount(l.review_count)}</a></span> : <span className="text-muted">{t.card.noReviews}</span>}
            <span className="flex items-center gap-1.5 text-muted"><MapPin size={15} />{province}، {city}</span>
          </div>
        </div>
        <StayActions id={l.id} />
      </div>

      {/* gallery */}
      <div className="grid h-[260px] grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-xl2 sm:h-[420px] sm:gap-3 md:h-[480px]">
        {l.images.map((seed, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={seed} src={imgUrl(seed, scenes[i] ?? l.scene)} alt={i === 0 ? title : ""} className={`h-full w-full object-cover ${i === 0 ? "col-span-4 row-span-2 sm:col-span-2" : "hidden sm:block"}`} />
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-6">
          <section className="card-xl p-6 md:p-8">
            <div className="grid gap-3 sm:grid-cols-3">
              {spec(BedDouble, t.stay.bedrooms, fmtNum(l.rooms, locale))}
              {spec(Users, t.stay.capacity, `${fmtNum(l.capacity_std, locale)}–${fmtNum(l.capacity_max, locale)} ${t.units.person}`)}
              {l.area ? spec(Ruler, t.stay.area, `${fmtNum(l.area, locale)} ${t.units.m2}`) : null}
            </div>
            <h2 className="mb-3 mt-8 text-xl font-semibold">{t.stay.about}</h2>
            <p className="max-w-[75ch] whitespace-pre-line text-[15px] leading-8 text-ink-soft">{pick(row, "description", locale)}</p>
          </section>

          <section className="card-xl p-6 md:p-8">
            <h2 className="mb-5 text-xl font-semibold">{t.stay.amenities}</h2>
            <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {l.amenities.map((a) => { const I = AMENITY_ICON[a]; return <li key={a} className="flex items-center gap-3 text-[15px]">{I && <I size={20} strokeWidth={1.6} className="text-ink-soft" />}{t.amenities[a as keyof typeof t.amenities] ?? a}</li>; })}
            </ul>
          </section>

          {l.units.length > 0 && (
            <section className="card-xl p-6 md:p-8">
              <h2 className="mb-5 text-xl font-semibold">{t.stay.units}</h2>
              <ul className="divide-y divide-line">
                {l.units.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div><div className="font-medium">{pick(u as unknown as Record<string, unknown>, "name", locale)}</div><div className="text-sm text-muted">{t.stay.unitCapacity(u.capacity_std)} · {t.card.rooms(u.rooms)}</div></div>
                    <div className="text-end"><span className="font-semibold">{fmtMoney(u.base_price, locale)}</span> <span className="text-sm text-muted">{t.units.toman} {t.card.perNight}</span></div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card-xl p-6 md:p-8">
            <h2 className="mb-5 text-xl font-semibold">{t.stay.rules}</h2>
            <dl className="grid gap-4 text-[15px] sm:grid-cols-2">
              <div className="flex justify-between border-b border-line pb-3"><dt className="text-muted">{t.stay.checkInTime}</dt><dd>{fmtNum(14, locale)}:{fmtNum(0, locale)}{fmtNum(0, locale)}</dd></div>
              <div className="flex justify-between border-b border-line pb-3"><dt className="text-muted">{t.stay.checkOutTime}</dt><dd>{fmtNum(12, locale)}:{fmtNum(0, locale)}{fmtNum(0, locale)}</dd></div>
              <div className="flex justify-between border-b border-line pb-3"><dt className="text-muted">{t.stay.rulePets}</dt><dd>{l.pets_allowed ? t.stay.allowed : t.stay.notAllowed}</dd></div>
              <div className="flex justify-between border-b border-line pb-3"><dt className="text-muted">{t.stay.ruleParty}</dt><dd>{l.parties_allowed ? t.stay.allowed : t.stay.notAllowed}</dd></div>
            </dl>
            <h3 className="mb-2 mt-7 flex items-center gap-2 text-[16px] font-semibold"><ShieldCheck size={18} />{t.stay.cancellation}</h3>
            <p className="max-w-[70ch] text-[14px] leading-7 text-muted">{policyText}</p>
          </section>

          <section className="card-xl p-6 md:p-8">
            <h2 className="mb-2 text-xl font-semibold">{t.stay.location}</h2>
            <p className="mb-4 text-sm text-muted">{province}، {city} — {t.stay.locationNote}</p>
            <div className="relative h-52 overflow-hidden rounded-lg2 bg-surface-alt">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imgUrl("map-" + l.city_slug, l.scene)} alt="" className="h-full w-full object-cover opacity-60 blur-[2px]" />
              <span className="absolute inset-0 grid place-items-center"><span className="grid h-14 w-14 place-items-center rounded-full bg-primary shadow-float"><MapPin /></span></span>
            </div>
          </section>

          <section id="reviews" className="card-xl p-6 md:p-8">
            <h2 className="mb-5 text-xl font-semibold">{t.stay.reviews}{l.review_count > 0 && <span className="ms-2 text-base font-normal text-muted">{t.stay.reviewsCount(l.review_count)}</span>}</h2>
            {l.reviews.length === 0 ? <p className="text-muted">{t.stay.noReviews}</p> : (
              <ul className="grid gap-6 md:grid-cols-2">
                {l.reviews.map((r) => (
                  <li key={r.id} className="rounded-lg2 bg-surface-alt p-5">
                    <div className="flex items-center justify-between"><span className="font-medium">{r.name}</span><span className="flex items-center gap-1 text-sm"><Star size={14} className="fill-star text-star" />{fmtNum(r.rating, locale)}</span></div>
                    <p className="mt-1 text-xs text-muted">{formatDate(r.created_at.slice(0, 10), locale, { month: "long", year: "numeric" })}</p>
                    <p className="mt-3 text-[14px] leading-7">{r.comment}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <HostChat listingId={l.id} hostName={l.host_display} isOwner={isOwner} />
        </div>

        <aside>
          <StayBooking
            l={{ id: l.id, type: l.type, units: l.units, capacity_std: l.capacity_std, capacity_max: l.capacity_max, base_price: l.base_price, discount_percent: l.discount_percent, min_nights: l.min_nights, instant_book: l.instant_book, isOwner }}
            initial={{ checkIn: searchParams.checkIn, checkOut: searchParams.checkOut, guests: guestsParam }}
          />
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="card-xl mt-6 p-6 md:p-10">
          <h2 className="mb-7 text-2xl font-semibold md:text-[34px]">{t.stay.similar}</h2>
          <Rail>{similar.map((s) => <ListingCard key={s.id} l={s} />)}</Rail>
        </section>
      )}

      {/* mobile bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-line bg-surface px-5 py-3 lg:hidden">
        <div><span className="text-lg font-semibold">{fmtMoney(final, locale)}</span> <span className="text-xs text-muted">{t.units.toman} {t.card.perNight}</span></div>
        <a href="#booking" className="btn-primary !px-8 !py-3">{t.booking.reserve}</a>
      </div>
    </div>
  );
}

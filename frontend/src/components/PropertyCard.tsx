import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpLeft, BedDouble, Heart, House, MapPin, Maximize2, Users } from "lucide-react";
import { attr, coverOf, priceOf, sectionOf, type Property } from "../lib/types";
import { faNum, toman } from "../lib/format";

/** Terra property card: tall photo, lime price pill on the photo, round arrow button, quiet text below. */
export default function PropertyCard({ property, showSection = false }: { property: Property; showSection?: boolean }) {
  const [fav, setFav] = useState(false);
  const cfg = sectionOf(property.section_type);
  const image = coverOf(property);
  const rooms = attr(property, ["bedrooms", "rooms", "room_count"]);
  const capacity = attr(property, ["capacity", "guest_capacity"]);
  const area = attr(property, ["area", "area_size", "built_area", "meter"]);
  const price = priceOf(property);
  return (
    <Link to={`/property/${property.slug}/`} className="group block min-w-0">
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg2 bg-surface-alt">
        {image
          ? <img src={image.media_url} alt={image.alt_text || property.title} loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
          : <div className="flex size-full flex-col items-center justify-center gap-2 text-muted"><House size={34} /><span className="text-xs">تصویر ثبت نشده</span></div>}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/35 to-transparent" aria-hidden />
        <span className="absolute end-3 top-3 rounded-full bg-primary px-3 py-1.5 text-[12px] font-semibold">
          {price == null ? "تماس بگیرید" : <>{toman(price)}<span className="font-normal">{cfg.priceSuffix}</span></>}
        </span>
        <button type="button" aria-label={fav ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"} aria-pressed={fav}
          onClick={(e) => { e.preventDefault(); setFav(!fav); }}
          className="absolute start-3 top-3 grid size-10 place-items-center rounded-full bg-white/90 backdrop-blur transition hover:bg-white">
          <Heart size={17} className={fav ? "animate-pop fill-danger text-danger" : ""} />
        </button>
        {showSection && <span className="absolute bottom-3 end-3 rounded-full bg-white/95 px-3 py-1 text-[11px] font-medium">{cfg.title}</span>}
        <span className="absolute bottom-3 start-3 grid size-10 place-items-center rounded-full bg-white transition group-hover:bg-primary"><ArrowUpLeft size={18} /></span>
      </div>
      <div className="px-1 pt-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-1 text-[17px] font-semibold leading-snug">{property.title}</h3>
          <span className="shrink-0 pt-0.5 text-[11px] text-muted">{property.property_type_name}</span>
        </div>
        <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted"><MapPin size={14} />{[property.city_name, property.province_name].filter(Boolean).join("، ") || "موقعیت ثبت نشده"}</p>
        {(capacity || rooms || area) && <div className="mt-3 flex flex-wrap gap-2 text-[12px] text-ink-soft">
          {capacity && <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-2.5 py-1"><Users size={13} />{faNum(capacity)} نفر</span>}
          {rooms && <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-2.5 py-1"><BedDouble size={13} />{faNum(rooms)} اتاق</span>}
          {area && <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-2.5 py-1"><Maximize2 size={13} />{faNum(area)} متر</span>}
        </div>}
        {property.section_type === "rent" && property.deposit_amount != null && <p className="mt-2.5 text-[12px] text-muted">ودیعه: {toman(property.deposit_amount)}</p>}
      </div>
    </Link>
  );
}

export function CardSkeleton({ n = 4 }: { n?: number }) {
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" aria-hidden>{Array.from({ length: n }, (_, i) => <div key={i} className="animate-pulse"><div className="aspect-[3/4] rounded-lg2 bg-surface-alt" /><div className="mt-4 h-4 w-3/4 rounded bg-surface-alt" /><div className="mt-2 h-3 w-1/2 rounded bg-surface-alt" /></div>)}</div>;
}


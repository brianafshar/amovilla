import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpLeft, BedDouble, Building2, CalendarDays, ChevronDown, ChevronLeft, Compass, House, MapPin, Search, Users, Wallet } from "lucide-react";
import { api } from "../lib/api";

export type Section = "short_stay" | "rent" | "sale";
type Media = { id: number; media_type: string; media_url: string; alt_text: string; is_cover: boolean; sort_order: number };
type Property = {
  id: string; slug: string; title: string; section_type: Section; property_type_name: string;
  description: string; city: string; city_name: string; province_name: string; media: Media[];
  attribute_values: { id: number; key: string; label: string; value: unknown }[]; amenity_names: string[];
  base_price_per_night: number | null; monthly_rent_amount: number | null; deposit_amount: number | null; sale_price: number | null; published_at?: string | null; is_featured?: boolean;
};
type City = { id: number; name: string; slug: string };
type PropertyType = { id: number; name: string; slug: string; applicable_sections: string[] };
type ApiList<T> = T[] | { results: T[] };
const configs: Record<Section, { title: string; eyebrow: string; headline: string; description: string; searchTitle: string; searchDescription: string; path: string; searchPath: string; icon: typeof House; priceLabel: string; priceSuffix: string; highlights: string[] }> = {
  short_stay: {
    title: "اجاره کوتاه‌مدت", eyebrow: "STAY YOUR WAY", headline: "اقامت بعدی‌ات را همین‌جا پیدا کن.", description: "از ویلای استخردار تا کلبه‌ای دنج؛ اقامتگاهی متناسب با حال‌وهوای سفرت انتخاب کن.",
    searchTitle: "اقامتگاه مناسب سفرت را پیدا کن", searchDescription: "مقصد، تاریخ و تعداد همراهانت را انتخاب کن.", path: "/short-stay/", searchPath: "/short-stay/search/", icon: House, priceLabel: "قیمت هر شب", priceSuffix: " / شب", highlights: ["ویلا و اقامتگاه", "انتخاب بر اساس مقصد", "رزرو و پرداخت آنلاین"]
  },
  rent: {
    title: "رهن و اجاره", eyebrow: "FIND YOUR NEXT HOME", headline: "خانه‌ای برای فصل تازه زندگی.", description: "ملک‌های مسکونی را بر اساس شهر، نوع ملک و بودجه بررسی کن و برای بازدید درخواست بده.",
    searchTitle: "خانه موردنظرت را جست‌وجو کن", searchDescription: "شهر، نوع ملک و محدوده اجاره ماهانه را مشخص کن.", path: "/rent/", searchPath: "/rent/search/", icon: Building2, priceLabel: "اجاره ماهانه", priceSuffix: " / ماه", highlights: ["شرایط مالی شفاف", "موقعیت و مشخصات ملک", "درخواست بازدید"]
  },
  sale: {
    title: "خرید و فروش", eyebrow: "A PLACE TO CALL YOURS", headline: "انتخابی مطمئن برای ماندن.", description: "برای خرید خانه یا سرمایه‌گذاری، ملک‌ها را با اطلاعات و قیمت ثبت‌شده مقایسه کن.",
    searchTitle: "ملک موردنظرت را پیدا کن", searchDescription: "مقصد، نوع ملک و بازه قیمت خرید را انتخاب کن.", path: "/buy/", searchPath: "/buy/search/", icon: Compass, priceLabel: "قیمت کل", priceSuffix: "", highlights: ["مشخصات قابل بررسی", "موقعیت ملک", "درخواست بازدید"]
  }
};
function listOf<T>(value: ApiList<T>): T[] { return Array.isArray(value) ? value : value.results || []; }
function formatMoney(value: number | null | undefined): string { return value == null ? "تماس برای قیمت" : new Intl.NumberFormat("fa-IR").format(value) + " تومان"; }
function priceOf(property: Property): number | null {
  if (property.section_type === "short_stay") return property.base_price_per_night;
  if (property.section_type === "rent") return property.monthly_rent_amount;
  return property.sale_price;
}
function coverOf(property: Property): Media | undefined {
  const images = property.media.filter((item) => item.media_type === "image");
  return images.find((item) => item.is_cover) || images[0];
}
function attr(property: Property, keys: string[]): string | null {
  const item = property.attribute_values.find((entry) => keys.includes(entry.key));
  return item && (typeof item.value === "string" || typeof item.value === "number") ? String(item.value) : null;
}
function PropertyCard({ property, section }: { property: Property; section: Section }) {
  const image = coverOf(property);
  const config = configs[section];
  const rooms = attr(property, ["bedrooms", "rooms", "room_count"]);
  const area = attr(property, ["area", "area_size", "built_area", "meter"]);
  const capacity = attr(property, ["capacity", "guest_capacity"]);
  return <Link to={"/property/" + property.slug + "/"} className="group min-w-0">
    <div className="relative aspect-[4/3.5] overflow-hidden rounded-[24px] bg-[#e7eadd]">
      {image ? <img src={image.media_url} alt={image.alt_text || property.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105"/> : <div className="flex h-full flex-col items-center justify-center gap-2 text-[#7b866d]"><House size={36}/><span className="text-xs">تصویر ثبت نشده</span></div>}
      <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold">{property.property_type_name}</span>
      {property.is_featured && <span className="absolute left-3 top-3 rounded-full bg-[#C8F26B] px-3 py-1.5 text-[10px] font-bold">ویژه</span>}
      <span className="absolute bottom-3 left-3 grid size-9 place-items-center rounded-full bg-white text-[#111] transition group-hover:bg-[#C8F26B]"><ArrowUpLeft size={18}/></span>
    </div>
    <div className="px-1 pt-4">
      <h3 className="line-clamp-1 text-sm font-extrabold">{property.title}</h3>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-[#777a72]"><MapPin size={13}/>{[property.city_name, property.province_name].filter(Boolean).join("، ") || "موقعیت ثبت نشده"}</p>
      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-[#777a72]">{capacity && <span className="flex items-center gap-1"><Users size={13}/>{capacity} نفر</span>}{rooms && <span className="flex items-center gap-1"><BedDouble size={13}/>{rooms} اتاق</span>}{area && <span>{area} متر</span>}</div>
      <p className="mt-3 border-t border-[#eee] pt-3 text-xs font-extrabold">{formatMoney(priceOf(property))}{config.priceSuffix}</p>
      {section === "rent" && property.deposit_amount != null && <p className="mt-1 text-[11px] text-[#777a72]">ودیعه: {formatMoney(property.deposit_amount)}</p>}
    </div>
  </Link>;
}
function PageHeader() {
  return <header className="mx-auto flex max-w-[1280px] items-center justify-between px-5 py-5 md:px-9">
    <Link to="/" className="flex items-center gap-2.5"><span className="grid size-10 place-items-center rounded-[14px] bg-[#C8F26B]"><House size={21}/></span><span className="text-xl font-black">عموویلا</span></Link>
    <nav className="hidden items-center gap-7 text-xs font-semibold text-[#55594f] md:flex"><Link to="/short-stay/">اجاره کوتاه‌مدت</Link><Link to="/rent/">رهن و اجاره</Link><Link to="/buy/">خرید و فروش</Link></nav>
    <Link to="/account" className="rounded-full border border-[#dedfd8] px-4 py-2.5 text-xs font-bold hover:bg-white">ورود / ثبت‌نام</Link>
  </header>;
}
function SearchForm({ section, cities, types, onSubmit, initial }: { section: Section; cities: City[]; types: PropertyType[]; onSubmit: (params: URLSearchParams) => void; initial?: URLSearchParams }) {
  const config = configs[section];
  const [city, setCity] = useState(initial?.get("city") || "");
  const [propertyType, setPropertyType] = useState(initial?.get("property_type") || "");
  const [minPrice, setMinPrice] = useState(initial?.get("min_price") || "");
  const [maxPrice, setMaxPrice] = useState(initial?.get("max_price") || "");
  const [checkIn, setCheckIn] = useState(initial?.get("check_in") || "");
  const [checkOut, setCheckOut] = useState(initial?.get("check_out") || "");
  const [guests, setGuests] = useState(initial?.get("guests") || "2");
  const [search, setSearch] = useState(initial?.get("search") || "");
  function submit(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (propertyType) params.set("property_type", propertyType);
    if (minPrice) params.set("min_price", minPrice);
    if (maxPrice) params.set("max_price", maxPrice);
    if (search.trim()) params.set("search", search.trim());
    if (section === "short_stay") {
      if (checkIn) params.set("check_in", checkIn);
      if (checkOut) params.set("check_out", checkOut);
      if (guests) params.set("guests", guests);
    }
    onSubmit(params);
  }
  return <form onSubmit={submit} className="rounded-[28px] bg-white p-5 md:p-7">
    <div className="mb-5"><h2 className="text-lg font-black">{config.searchTitle}</h2><p className="mt-1 text-xs leading-6 text-[#777a72]">{config.searchDescription}</p></div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <label className="flex flex-col gap-2 text-[11px] font-bold text-[#777a72]">شهر مقصد
        <select value={city} onChange={(e) => setCity(e.target.value)} className="h-12 rounded-xl border border-[#e6e6e6] bg-[#fafaf8] px-3 text-sm text-[#171a16] outline-none focus:border-[#9dbb5b]"><option value="">همه شهرها</option>{cities.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}</select>
      </label>
      <label className="flex flex-col gap-2 text-[11px] font-bold text-[#777a72]">نوع ملک
        <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className="h-12 rounded-xl border border-[#e6e6e6] bg-[#fafaf8] px-3 text-sm text-[#171a16] outline-none focus:border-[#9dbb5b]"><option value="">همه انواع</option>{types.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}</select>
      </label>
      <label className="flex flex-col gap-2 text-[11px] font-bold text-[#777a72]">حداقل {config.priceLabel}
        <input inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="بدون محدودیت" className="h-12 rounded-xl border border-[#e6e6e6] bg-[#fafaf8] px-3 text-sm text-[#171a16] outline-none focus:border-[#9dbb5b]"/>
      </label>
      <label className="flex flex-col gap-2 text-[11px] font-bold text-[#777a72]">حداکثر {config.priceLabel}
        <input inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="بدون محدودیت" className="h-12 rounded-xl border border-[#e6e6e6] bg-[#fafaf8] px-3 text-sm text-[#171a16] outline-none focus:border-[#9dbb5b]"/>
      </label>
      {section === "short_stay" && <>
        <label className="flex flex-col gap-2 text-[11px] font-bold text-[#777a72]">تاریخ ورود<input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className="h-12 rounded-xl border border-[#e6e6e6] bg-[#fafaf8] px-3 text-sm text-[#171a16]"/></label>
        <label className="flex flex-col gap-2 text-[11px] font-bold text-[#777a72]">تاریخ خروج<input type="date" min={checkIn || undefined} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className="h-12 rounded-xl border border-[#e6e6e6] bg-[#fafaf8] px-3 text-sm text-[#171a16]"/></label>
        <label className="flex flex-col gap-2 text-[11px] font-bold text-[#777a72]">تعداد مهمان<input type="number" min="1" max="30" value={guests} onChange={(e) => setGuests(e.target.value)} className="h-12 rounded-xl border border-[#e6e6e6] bg-[#fafaf8] px-3 text-sm text-[#171a16]"/></label>
      </>}
      <label className="flex flex-col gap-2 text-[11px] font-bold text-[#777a72]">جست‌وجو در عنوان و توضیحات
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="مثلاً ویلای ساحلی" className="h-12 rounded-xl border border-[#e6e6e6] bg-[#fafaf8] px-3 text-sm text-[#171a16] outline-none focus:border-[#9dbb5b]"/>
      </label>
    </div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-[10px] leading-5 text-[#8a8c84]">{section === "short_stay" ? "تاریخ و نفرات در URL حفظ می‌شوند؛ تأیید موجودی در مرحله رزرو انجام خواهد شد." : "در این بخش، پرداخت معامله در سایت انجام نمی‌شود؛ برای بازدید درخواست ثبت می‌کنی."}</p><button className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#C8F26B] px-7 text-sm font-extrabold hover:bg-[#B9E656]"><Search size={16}/> جست‌وجوی ملک</button></div>
  </form>;
}
export function SectionLandingPage({ section }: { section: Section }) {
  const config = configs[section];
  const navigate = useNavigate();
  const [cities, setCities] = useState<City[]>([]);
  const [types, setTypes] = useState<PropertyType[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    Promise.all([
      api<ApiList<City>>("/locations/cities/"),
      api<ApiList<PropertyType>>("/catalog/property-types/"),
      api<ApiList<Property>>("/properties/?section=" + section + "&ordering=-published_at")
    ]).then(([cityResult, typeResult, propertyResult]) => {
      if (!active) return;
      setCities(listOf(cityResult));
      setTypes(listOf(typeResult).filter((item) => !item.applicable_sections.length || item.applicable_sections.includes(section)));
      setProperties(listOf(propertyResult).slice(0, 8));
      setLoading(false);
    }).catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [section]);
  const featured = properties.filter((item) => (item as Property & { is_featured?: boolean }).is_featured);
  function go(params: URLSearchParams) { navigate(config.searchPath + (params.toString() ? "?" + params.toString() : "")); }
  return <main dir="rtl" className="min-h-screen bg-[#EFEFEF] text-[#111]">
    <PageHeader/>
    <div className="mx-auto max-w-[1280px] px-5 pb-16 md:px-9">
      <section className="relative overflow-hidden rounded-[32px] bg-[#e1e7d8] p-7 md:p-14">
        <div className="pointer-events-none absolute -left-20 -top-24 size-80 rounded-full border border-[#c6cfba] md:size-[30rem]"/><div className="pointer-events-none absolute left-10 top-12 size-56 rounded-full border border-dashed border-[#c6cfba] md:size-[22rem]"/>
        <div className="relative max-w-[720px]">
          <p className="text-[11px] font-bold tracking-widest text-[#71834f]">{config.eyebrow}</p>
          <h1 className="mt-5 text-3xl font-black leading-[1.6] md:text-5xl">{config.headline}</h1>
          <p className="mt-4 max-w-xl text-sm leading-8 text-[#62685a]">{config.description}</p>
          <div className="mt-7 flex flex-wrap gap-2">{config.highlights.map((item) => <span key={item} className="rounded-full border border-[#cbd3bd] bg-white/60 px-4 py-2 text-[11px] font-semibold">{item}</span>)}</div>
        </div>
      </section>
      <section className="relative -mt-7 px-3 md:px-8"><SearchForm section={section} cities={cities} types={types} onSubmit={go}/></section>
      {types.length > 0 && <section className="pt-14"><div className="mb-5 flex items-center justify-between"><div><p className="text-[10px] font-bold text-[#71834f]">EXPLORE BY TYPE</p><h2 className="mt-2 text-2xl font-black">دسته‌بندی {config.title}</h2></div></div><div className="flex flex-wrap gap-2">{types.map((item) => <button key={item.id} onClick={() => go(new URLSearchParams({property_type:item.slug}))} className="rounded-full border border-[#d9dbd2] bg-white px-5 py-3 text-xs font-bold hover:border-[#9dbb5b] hover:bg-[#eaf9c4]">{item.name}</button>)}</div></section>}
      {featured.length > 0 && <section className="pt-14"><div className="mb-6"><p className="text-[10px] font-bold text-[#71834f]">HANDPICKED</p><h2 className="mt-2 text-2xl font-black">انتخاب‌های ویژه</h2></div><div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{featured.slice(0,4).map((item) => <PropertyCard key={item.id} property={item} section={section}/>)}</div></section>}
      <section className="pt-14"><div className="mb-6 flex items-end justify-between gap-3"><div><p className="text-[10px] font-bold text-[#71834f]">LATEST COLLECTION</p><h2 className="mt-2 text-2xl font-black">تازه‌ترین {config.title}</h2><p className="mt-2 text-xs text-[#777a72]">ملک‌های فعال و منتشرشده در این بخش</p></div><button onClick={() => go(new URLSearchParams())} className="flex items-center gap-1 text-xs font-bold">مشاهده همه <ChevronLeft size={15}/></button></div>
        {loading ? <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{[1,2,3,4].map((n) => <div key={n} className="aspect-[4/4] animate-pulse rounded-3xl bg-[#e1e2dc]"/>)}</div> : properties.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{properties.slice(0,8).map((item) => <PropertyCard key={item.id} property={item} section={section}/>)}</div> : <div className="rounded-2xl border border-dashed border-[#d9dbd2] bg-white p-8 text-center text-sm text-[#777a72]">در حال حاضر ملکی در این بخش منتشر نشده است.</div>}
      </section>
      <section className="mt-16 rounded-[28px] bg-[#171a16] p-8 text-white md:p-12"><p className="text-xs font-bold text-[#C8F26B]">AMOVILLA / {section.toUpperCase()}</p><h2 className="mt-4 text-2xl font-black">برای انتخاب بعدی آماده‌ای؟</h2><p className="mt-3 text-sm leading-7 text-white/65">{config.description}</p><button onClick={() => go(new URLSearchParams())} className="mt-6 rounded-full bg-[#C8F26B] px-6 py-3 text-sm font-extrabold text-[#111]">شروع جست‌وجو <ArrowUpLeft className="mr-1 inline" size={15}/></button></section>
    </div>
  </main>;
}
export function SearchResultsPage({ section }: { section: Section }) {
  const config = configs[section];
  const [searchParams, setSearchParams] = useSearchParams();
  const [cities, setCities] = useState<City[]>([]);
  const [types, setTypes] = useState<PropertyType[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [sort, setSort] = useState("newest");
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const queryKey = searchParams.toString();
  useEffect(() => {
    let active = true;
    Promise.all([api<ApiList<City>>("/locations/cities/"), api<ApiList<PropertyType>>("/catalog/property-types/")]).then(([cityResult, typeResult]) => {
      if (!active) return;
      setCities(listOf(cityResult));
      setTypes(listOf(typeResult).filter((item) => !item.applicable_sections.length || item.applicable_sections.includes(section)));
    }).catch(() => undefined);
    return () => { active = false; };
  }, [section]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    const params = new URLSearchParams({section});
    ["city","property_type","min_price","max_price","search"].forEach((key) => { const value = searchParams.get(key); if (value) params.set(key,value); });
    if (searchParams.get("ordering")) params.set("ordering",searchParams.get("ordering")!);
    api<ApiList<Property>>("/properties/?" + params.toString()).then((value) => {
      if (!active) return;
      setProperties(listOf(value));
      setLoading(false);
    }).catch(() => { if (active) { setError(true); setLoading(false); } });
    return () => { active = false; };
  }, [section, queryKey]);
  const sorted = useMemo(() => {
    const items = [...properties];
    if (sort === "price_low") items.sort((a,b) => (priceOf(a) ?? Number.MAX_SAFE_INTEGER) - (priceOf(b) ?? Number.MAX_SAFE_INTEGER));
    if (sort === "price_high") items.sort((a,b) => (priceOf(b) ?? -1) - (priceOf(a) ?? -1));
    if (sort === "newest") items.sort((a,b) => (b.published_at || "").localeCompare(a.published_at || ""));
    return items;
  }, [properties, sort]);
  const pageSize = 12;
  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visible = sorted.slice((currentPage-1)*pageSize, currentPage*pageSize);
  function apply(params: URLSearchParams) { setSearchParams(params); }
  const initial = new URLSearchParams(queryKey);
  return <main dir="rtl" className="min-h-screen bg-[#EFEFEF] text-[#111]">
    <PageHeader/>
    <div className="mx-auto max-w-[1280px] px-5 pb-20 md:px-9">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-bold tracking-widest text-[#71834f]">SEARCH / {section.toUpperCase()}</p><h1 className="mt-2 text-3xl font-black">{config.title}</h1><p className="mt-2 text-sm text-[#777a72]">نتایج بر اساس اطلاعات ثبت‌شده در عموویلا</p></div><Link to={config.path} className="rounded-full border border-[#d9dbd2] bg-white px-4 py-2.5 text-xs font-bold">بازگشت به صفحه {config.title}</Link></div>
      <SearchForm key={queryKey} section={section} cities={cities} types={types} initial={initial} onSubmit={apply}/>
      <div className="mt-9 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-black">ملک‌های پیدا شده</h2><p className="mt-1 text-xs text-[#777a72]">{loading ? "در حال دریافت نتایج..." : new Intl.NumberFormat("fa-IR").format(sorted.length) + " نتیجه"}</p></div><label className="flex items-center gap-2 text-xs text-[#777a72]">مرتب‌سازی<select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-full border border-[#dedfd8] bg-white px-4 py-2.5 text-xs font-bold text-[#171a16]"><option value="newest">جدیدترین</option><option value="price_low">ارزان‌ترین</option><option value="price_high">گران‌ترین</option></select></label></div>
      {error && <div role="alert" className="mt-5 rounded-2xl border border-red-200 bg-white p-5 text-sm text-[#a33]">دریافت نتایج با خطا روبه‌رو شد. اتصال سرویس را بررسی و دوباره تلاش کن.</div>}
      {loading ? <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{Array.from({length:8},(_,i)=><div key={i} className="aspect-[4/4] animate-pulse rounded-3xl bg-[#e1e2dc]"/>)}</div> : !error && visible.length ? <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 lg:grid-cols-4">{visible.map((item)=><PropertyCard key={item.id} property={item} section={section}/>)}</div> : !error ? <div className="mt-6 rounded-[28px] border border-dashed border-[#d9dbd2] bg-white p-12 text-center"><Search size={28} className="mx-auto text-[#8a8c84]"/><h3 className="mt-4 text-base font-extrabold">ملکی با این مشخصات پیدا نشد</h3><p className="mt-2 text-sm text-[#777a72]">فیلترها را تغییر بده یا محدوده جست‌وجو را گسترده‌تر کن.</p><button onClick={()=>setSearchParams(new URLSearchParams())} className="mt-5 rounded-full bg-[#C8F26B] px-5 py-3 text-xs font-extrabold">پاک کردن فیلترها</button></div> : null}
      {!loading && pageCount > 1 && <div className="mt-10 flex items-center justify-center gap-2"><button disabled={currentPage<=1} onClick={()=>{const p=new URLSearchParams(queryKey);p.set("page",String(currentPage-1));setSearchParams(p);}} className="rounded-full border bg-white px-4 py-2 text-xs disabled:opacity-40">قبلی</button><span className="px-3 text-xs">صفحه {new Intl.NumberFormat("fa-IR").format(currentPage)} از {new Intl.NumberFormat("fa-IR").format(pageCount)}</span><button disabled={currentPage>=pageCount} onClick={()=>{const p=new URLSearchParams(queryKey);p.set("page",String(currentPage+1));setSearchParams(p);}} className="rounded-full border bg-white px-4 py-2 text-xs disabled:opacity-40">بعدی</button></div>}
    </div>
  </main>;
}

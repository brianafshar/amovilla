import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Route, Routes, useNavigate } from "react-router-dom";
import AccountPage from "./pages/AccountPage";
import { SectionLandingPage, SearchResultsPage } from "./pages/CatalogPages";
import { ArrowLeft, ArrowUpLeft, BedDouble, Building2, Check, ChevronDown, ChevronLeft, Compass, Heart, House, MapPin, Menu, Search, ShieldCheck, Sparkles, Users, X } from "lucide-react";
import { api } from "./lib/api";

type Section = "short_stay" | "rent" | "sale";
type Media = { id: number; media_type: string; media_url: string; alt_text: string; is_cover: boolean; sort_order: number };
type Property = {
  id: string; slug: string; title: string; section_type: Section; property_type_name: string;
  description: string; city: string; city_name: string; province_name: string; media: Media[];
  attribute_values: { id: number; key: string; label: string; value: unknown }[]; amenity_names: string[];
  base_price_per_night: number | null; monthly_rent_amount: number | null; sale_price: number | null;
};
type City = { id: number; name: string; slug: string; cover_image_url: string | null; description: string };
type ApiList<T> = T[] | { results: T[] };
const sections: { key: Section; title: string; subtitle: string; description: string; path: string; icon: typeof House }[] = [
  { key: "short_stay", title: "اجاره کوتاه‌مدت", subtitle: "برای چند روز زندگی متفاوت", description: "ویلا، سوئیت و اقامتگاه دلخواهت را برای سفر بعدی پیدا کن.", path: "/short-stay/", icon: House },
  { key: "rent", title: "رهن و اجاره", subtitle: "خانه‌ای برای فصل تازه زندگی", description: "ملک‌های مسکونی را با شرایط مالی و موقعیت مناسب بررسی کن.", path: "/rent/", icon: Building2 },
  { key: "sale", title: "خرید و فروش", subtitle: "انتخابی برای ماندن", description: "برای پیدا کردن خانه بعدی یا سرمایه‌گذاری جست‌وجو کن.", path: "/buy/", icon: Compass },
];
function listOf<T>(value: ApiList<T>): T[] { return Array.isArray(value) ? value : value.results || []; }
function money(value: number | null): string { return value == null ? "تماس برای قیمت" : new Intl.NumberFormat("fa-IR").format(value) + " تومان"; }
function coverOf(property: Property): Media | undefined {
  const images = property.media.filter((item) => item.media_type === "image");
  return images.find((item) => item.is_cover) || images[0];
}
function priceOf(property: Property): string {
  if (property.section_type === "short_stay") return property.base_price_per_night == null ? "تماس برای قیمت" : money(property.base_price_per_night) + " / شب";
  if (property.section_type === "rent") return property.monthly_rent_amount == null ? "تماس برای قیمت" : money(property.monthly_rent_amount) + " / ماه";
  return money(property.sale_price);
}
function attribute(property: Property, keys: string[]): string | null {
  const item = property.attribute_values.find((entry) => keys.includes(entry.key));
  return item && (typeof item.value === "string" || typeof item.value === "number") ? String(item.value) : null;
}
function PropertyCard({ property }: { property: Property }) {
  const image = coverOf(property);
  const label = sections.find((item) => item.key === property.section_type)?.title || "ملک";
  const rooms = attribute(property, ["bedrooms", "rooms", "room_count"]);
  const capacity = attribute(property, ["capacity", "guest_capacity"]);
  return <Link to={"/property/" + property.slug + "/"} className="group block min-w-0">
    <div className="relative aspect-[4/4.7] overflow-hidden rounded-[24px] bg-[#e7eadd]">
      {image ? <img src={image.media_url} alt={image.alt_text || property.title} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105"/> : <div className="flex h-full flex-col items-center justify-center gap-3 text-[#7b866d]"><House size={40}/><span className="text-xs">تصویر ثبت نشده</span></div>}
      <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-bold">{label}</span>
      <span className="absolute bottom-3 left-3 grid size-10 place-items-center rounded-full bg-white transition group-hover:bg-primary"><ArrowUpLeft size={19}/></span>
      <span className="absolute left-3 top-3 grid size-9 place-items-center rounded-full bg-white/90"><Heart size={16}/></span>
    </div>
    <div className="px-1 pt-4">
      <div className="flex items-start justify-between gap-2"><h3 className="line-clamp-1 text-sm font-extrabold">{property.title}</h3><span className="shrink-0 text-[10px] text-[#85877f]">{property.property_type_name}</span></div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-[#777a72]"><MapPin size={13}/>{[property.city_name, property.province_name].filter(Boolean).join("، ") || "موقعیت ثبت نشده"}</p>
      <div className="mt-3 flex gap-3 text-[11px] text-[#777a72]">{capacity && <span className="flex items-center gap-1"><Users size={13}/>{capacity} نفر</span>}{rooms && <span className="flex items-center gap-1"><BedDouble size={13}/>{rooms} اتاق</span>}</div>
      <p className="mt-3 border-t border-[#eee] pt-3 text-xs font-extrabold">{priceOf(property)}</p>
    </div>
  </Link>;
}
function Heading({ eyebrow, title, description, href }: { eyebrow: string; title: string; description: string; href?: string }) {
  return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-[11px] font-extrabold tracking-wider text-[#71834f]">{eyebrow}</p><h2 className="text-2xl font-black md:text-3xl">{title}</h2><p className="mt-2 text-sm leading-7 text-[#777a72]">{description}</p></div>{href && <Link to={href} className="inline-flex items-center gap-2 rounded-full border border-[#dedfd8] px-4 py-2.5 text-xs font-bold hover:bg-[#eaf9c4]">مشاهده همه <ChevronLeft size={15}/></Link>}</div>;
}
function HomePage() {
  const navigate = useNavigate();
  const [properties, setProperties] = useState<Record<Section, Property[]>>({ short_stay: [], rent: [], sale: [] });
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [section, setSection] = useState<Section>("short_stay");
  const [city, setCity] = useState("");
  useEffect(() => {
    let mounted = true;
    Promise.allSettled([
      api<ApiList<Property>>("/properties/?section=short_stay&ordering=-published_at"),
      api<ApiList<Property>>("/properties/?section=rent&ordering=-published_at"),
      api<ApiList<Property>>("/properties/?section=sale&ordering=-published_at"),
      api<ApiList<City>>("/locations/cities/"),
    ]).then((results) => {
      if (!mounted) return;
      const next: Record<Section, Property[]> = { short_stay: [], rent: [], sale: [] };
      results.slice(0, 3).forEach((result, index) => {
        if (result.status === "fulfilled") next[sections[index].key] = listOf(result.value as ApiList<Property>).slice(0, 6);
      });
      setProperties(next);
      if (results[3].status === "fulfilled") {
        const cityResult = results[3] as PromiseFulfilledResult<ApiList<City>>;
        setCities(listOf(cityResult.value));
      }
      setApiUnavailable(results.every((result) => result.status === "rejected"));
      setLoading(false);
    });
    return () => { mounted = false; };
  }, []);
  const allProperties = useMemo(() => properties.short_stay.concat(properties.rent, properties.sale), [properties]);
  const destinations = useMemo(() => {
    const counts = new Map<string, number>();
    allProperties.forEach((item) => counts.set(String(item.city), (counts.get(String(item.city)) || 0) + 1));
    return cities.filter((item) => counts.has(String(item.id))).map((item) => ({ ...item, count: counts.get(String(item.id)) || 0 })).sort((a, b) => b.count - a.count).slice(0, 6);
  }, [allProperties, cities]);
  const heroProperty = properties.short_stay[0] || properties.rent[0] || properties.sale[0];
  const heroImage = heroProperty ? coverOf(heroProperty) : undefined;
  function search(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    const path = section === "short_stay" ? "/short-stay/search/" : section === "rent" ? "/rent/search/" : "/buy/search/";
    navigate(path + (params.toString() ? "?" + params.toString() : ""));
  }
  return <main className="min-h-screen overflow-hidden bg-[#f7f7f4] text-[#171a16]" dir="rtl">
    <header className="relative z-30 mx-auto flex max-w-[1280px] items-center justify-between px-5 py-5 md:px-9">
      <Link to="/" className="flex items-center gap-2.5"><span className="grid size-10 place-items-center rounded-[14px] bg-primary"><House size={21}/></span><span className="text-[1.35rem] font-black">عموویلا</span></Link>
      <nav className="hidden items-center gap-8 text-[13px] font-semibold text-[#55594f] lg:flex"><Link to="/short-stay/">اجاره کوتاه‌مدت</Link><Link to="/rent/">رهن و اجاره</Link><Link to="/buy/">خرید و فروش</Link><a href="#destinations">مقصدها</a><a href="#about">درباره ما</a></nav>
      <div className="hidden items-center gap-3 lg:flex"><Link to="/account" className="rounded-full border border-[#dedfd8] px-5 py-2.5 text-xs font-bold hover:bg-white">ورود / ثبت‌نام</Link><Link to="/short-stay/" className="rounded-full bg-primary px-5 py-2.5 text-xs font-extrabold hover:bg-[#b9e656]">رزرو اقامتگاه <ArrowUpLeft className="mr-1 inline" size={14}/></Link></div>
      <button className="grid size-10 place-items-center rounded-full border border-[#dedfd8] lg:hidden" aria-label="منو" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X size={20}/> : <Menu size={20}/>}</button>
      {mobileMenu && <nav className="absolute left-5 right-5 top-[76px] flex flex-col rounded-2xl border bg-white p-3 shadow-xl lg:hidden">{sections.map((item) => <Link key={item.key} to={item.path} onClick={() => setMobileMenu(false)} className="rounded-xl px-4 py-3 text-sm font-semibold hover:bg-[#f6f6f2]">{item.title}</Link>)}<Link to="/account" onClick={() => setMobileMenu(false)} className="rounded-xl px-4 py-3 text-sm font-semibold">ورود / ثبت‌نام</Link></nav>}
    </header>
    <section className="mx-auto max-w-[1280px] px-5 pb-16 pt-5 md:px-9 md:pb-24 md:pt-10">
      <div className="relative isolate min-h-[530px] overflow-hidden rounded-[2rem] bg-[#e8ebdf] md:min-h-[590px] md:rounded-[2.5rem]">
        {heroImage && <><img src={heroImage.media_url} alt={heroProperty?.title || "اقامتگاه عموویلا"} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover"/><div className="absolute inset-0 -z-10 bg-gradient-to-l from-[#111]/75 via-[#111]/35 to-transparent"/></>}
        {!heroImage && <><div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_75%_20%,#f9f9ee_0%,#dce4d0_38%,#e8ebdf_75%)]"/><div className="absolute -left-20 -top-20 -z-10 size-80 rounded-full border border-[#cbd3bd] md:size-[32rem]"/><div className="absolute left-8 top-12 -z-10 size-64 rounded-full border border-[#cbd3bd] md:size-[25rem]"/></>}
        <div className={"flex min-h-[530px] flex-col justify-center p-7 md:min-h-[590px] md:max-w-[760px] md:p-16 " + (heroImage ? "text-white" : "text-[#171a16]")}>
          <span className={"mb-6 inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 text-[11px] font-bold " + (heroImage ? "bg-white/15 text-white backdrop-blur" : "bg-white/75 text-[#536c2b]")}><Sparkles size={14}/> تجربه‌ای راحت‌تر برای انتخاب ملک</span>
          <h1 className="max-w-[680px] text-[2.55rem] font-black leading-[1.45] tracking-tight md:text-[4.25rem] md:leading-[1.35]">جای خوبت را پیدا کن، <span className={heroImage ? "text-primary" : "text-[#6b853d]"}>خاطره بساز.</span></h1>
          <p className={"mt-5 max-w-[490px] text-sm leading-8 md:text-base " + (heroImage ? "text-white/85" : "text-[#62685a]")}>از اقامت چندروزه تا خانه‌ای برای زندگی؛ انتخاب مناسب را در عموویلا پیدا کن.</p>
          <form onSubmit={search} className="mt-9 grid max-w-[720px] gap-2 rounded-[1.5rem] bg-white p-2 text-[#171a16] shadow-[0_16px_50px_rgba(0,0,0,.12)] md:grid-cols-[1fr_1fr_auto] md:items-center md:rounded-full">
            <label className="flex items-center gap-3 rounded-full px-4 py-2.5"><Compass className="shrink-0 text-[#75805e]" size={19}/><span className="min-w-0 flex-1"><span className="block text-[10px] font-bold text-[#85877f]">نوع جست‌وجو</span><select value={section} onChange={(event) => setSection(event.target.value as Section)} className="mt-1 w-full appearance-none bg-transparent text-xs font-bold outline-none"><option value="short_stay">اجاره کوتاه‌مدت</option><option value="rent">رهن و اجاره</option><option value="sale">خرید و فروش</option></select></span><ChevronDown size={14}/></label>
            <label className="flex items-center gap-3 border-t border-[#eee] px-4 py-2.5 md:border-r md:border-t-0"><MapPin className="shrink-0 text-[#75805e]" size={19}/><span className="min-w-0 flex-1"><span className="block text-[10px] font-bold text-[#85877f]">مقصد</span><select value={city} onChange={(event) => setCity(event.target.value)} className="mt-1 w-full appearance-none bg-transparent text-xs font-bold outline-none"><option value="">همه شهرها</option>{cities.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}</select></span><ChevronDown size={14}/></label>
            <button type="submit" className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-extrabold hover:bg-[#b9e656]"><Search size={17}/> جست‌وجو</button>
          </form>
          <div className={"mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11px] " + (heroImage ? "text-white/80" : "text-[#666c5e]")}><span className="inline-flex items-center gap-1.5"><Check size={14}/> اطلاعات ثبت‌شده</span><span className="inline-flex items-center gap-1.5"><Check size={14}/> انتخاب شفاف</span><span className="inline-flex items-center gap-1.5"><Check size={14}/> همراهی تا انتخاب</span></div>
        </div>
      </div>
    </section>
    <section className="mx-auto max-w-[1280px] px-5 pb-20 md:px-9 md:pb-28">
      <Heading eyebrow="AMOVILLA COLLECTION" title="تازه‌ترین انتخاب‌ها" description="ملک‌های فعال و منتشرشده، مستقیم از فهرست عموویلا."/>
      {apiUnavailable && <div role="status" className="mb-6 rounded-2xl border bg-white p-4 text-sm leading-7 text-[#777a72]">در حال حاضر ارتباط با سرویس دریافت اطلاعات برقرار نشد. لطفاً بعداً دوباره تلاش کن.</div>}
      <div className="space-y-12">{sections.map((item) => <div key={item.key}>
        <div className="mb-5 flex items-center justify-between"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-2xl bg-[#eaf9c4]"><item.icon size={19}/></span><div><h3 className="text-base font-extrabold">{item.title}</h3><p className="mt-1 text-[11px] text-[#85877f]">{item.subtitle}</p></div></div><Link to={item.path} className="inline-flex items-center gap-1 text-xs font-bold text-[#536c2b]">مشاهده همه <ChevronLeft size={15}/></Link></div>
        {loading ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{[0,1,2,3].map((n) => <div key={n} className="animate-pulse"><div className="aspect-[4/4.7] rounded-3xl bg-[#e8e9e3]"/><div className="mt-4 h-4 w-3/4 rounded bg-[#e8e9e3]"/></div>)}</div> : properties[item.key].length ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">{properties[item.key].slice(0,4).map((property) => <PropertyCard key={property.id} property={property}/>)}</div> : <div className="rounded-2xl border border-dashed border-[#d9dbd2] bg-white/60 px-5 py-8 text-center"><p className="text-sm font-bold text-[#55594f]">هنوز ملکی در این بخش منتشر نشده است.</p><p className="mt-2 text-xs text-[#85877f]">با انتشار ملک فعال، این قسمت به‌روزرسانی می‌شود.</p></div>}
      </div>)}</div>
    </section>
    <section id="destinations" className="bg-[#eef0e9] py-20 md:py-24"><div className="mx-auto max-w-[1280px] px-5 md:px-9">
      <Heading eyebrow="FIND YOUR PLACE" title="مقصدهایی برای کشف" description="شهرهایی که در حال حاضر ملک فعال در عموویلا دارند."/>
      {destinations.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">{destinations.map((item) => <Link key={item.id} to={"/destinations/" + item.slug + "/"} className="group relative flex min-h-[190px] flex-col justify-end overflow-hidden rounded-[24px] bg-[#dce2d2] p-5">
        {item.cover_image_url ? <img src={item.cover_image_url} alt={item.name} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"/> : <div className="absolute inset-0 bg-[linear-gradient(145deg,#e7eadf,#cbd5bd)]"/>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent"/><span className="relative text-lg font-extrabold text-white">{item.name}</span><span className="relative mt-1 text-[11px] text-white/85">{new Intl.NumberFormat("fa-IR").format(item.count)} ملک فعال</span>
      </Link>)}</div> : <div className="rounded-2xl border border-dashed border-[#cfd4c6] bg-white/60 p-8 text-center text-sm text-[#777a72]">{loading ? "در حال دریافت مقصدها..." : "هنوز مقصدی با ملک فعال برای نمایش وجود ندارد."}</div>}
    </div></section>
    <section className="mx-auto max-w-[1280px] px-5 py-20 md:px-9 md:py-28"><Heading eyebrow="THREE WAYS TO FIND HOME" title="از کجا شروع کنیم؟" description="هر مسیر، تجربه و جست‌وجوی مخصوص خودش را دارد."/>
      <div className="grid gap-4 md:grid-cols-3">{sections.map((item, index) => <Link key={item.key} to={item.path} className="group relative min-h-[260px] overflow-hidden rounded-[28px] bg-white p-7 transition hover:-translate-y-1 hover:shadow-[0_12px_36px_rgba(0,0,0,.06)] md:p-8">
        <span className="absolute left-6 top-6 text-5xl font-black text-[#f0f1eb]">0{index + 1}</span><span className="grid size-12 place-items-center rounded-2xl bg-[#eaf9c4]"><item.icon size={22}/></span><p className="mt-8 text-[11px] font-bold text-[#75864f]">{item.subtitle}</p><h3 className="mt-2 text-xl font-black">{item.title}</h3><p className="mt-3 max-w-[270px] text-sm leading-7 text-[#777a72]">{item.description}</p><span className="mt-6 inline-flex items-center gap-2 text-xs font-extrabold">مشاهده بخش <ArrowLeft size={15}/></span>
      </Link>)}</div>
    </section>
    <section id="about" className="mx-auto max-w-[1280px] px-5 pb-20 md:px-9 md:pb-28"><div className="flex flex-col justify-between gap-8 rounded-[32px] bg-[#171a16] p-8 text-white md:flex-row md:items-center md:p-12"><div><span className="inline-flex items-center gap-2 text-xs font-bold text-primary"><ShieldCheck size={16}/> انتخاب با اطمینان</span><h2 className="mt-4 max-w-xl text-2xl font-black leading-[1.7] md:text-3xl">برای پیدا کردن جای بعدی‌ات، از همین‌جا شروع کن.</h2><p className="mt-3 max-w-xl text-sm leading-7 text-white/60">عموویلا مسیر انتخاب و ارتباط با مجموعه را ساده‌تر می‌کند.</p></div><Link to="/account" className="inline-flex shrink-0 items-center justify-center gap-3 rounded-full bg-primary px-7 py-4 text-sm font-extrabold text-[#111] hover:bg-[#b9e656]">ورود به حساب کاربری <ArrowUpLeft size={17}/></Link></div></section>
    <footer className="border-t border-[#e6e7e0] bg-white"><div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-9">
      <div><Link to="/" className="flex items-center gap-2"><span className="grid size-9 place-items-center rounded-xl bg-primary"><House size={18}/></span><span className="text-xl font-black">عموویلا</span></Link><p className="mt-4 max-w-sm text-sm leading-7 text-[#777a72]">راهی ساده‌تر برای پیدا کردن اقامتگاه و ملک مناسب.</p></div>
      <div><h3 className="text-sm font-extrabold">دسترسی سریع</h3><div className="mt-4 flex flex-col gap-3 text-xs text-[#777a72]">{sections.map((item) => <Link key={item.key} to={item.path}>{item.title}</Link>)}</div></div>
      <div><h3 className="text-sm font-extrabold">همراه عموویلا</h3><div className="mt-4 flex flex-col gap-3 text-xs text-[#777a72]"><Link to="/account">حساب کاربری</Link><a href="#about">درباره ما</a><a href="#destinations">مقصدها</a></div></div>
    </div><div className="border-t border-[#eee] py-5 text-center text-[11px] text-[#999b94]">© {new Date().getFullYear()} عموویلا · تمامی حقوق محفوظ است.</div></footer>
  </main>;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/account" element={<AccountPage />} />
    <Route path="/short-stay/" element={<SectionLandingPage section="short_stay" />} />
    <Route path="/rent/" element={<SectionLandingPage section="rent" />} />
    <Route path="/buy/" element={<SectionLandingPage section="sale" />} />
    <Route path="/short-stay/search/" element={<SearchResultsPage section="short_stay" />} />
    <Route path="/rent/search/" element={<SearchResultsPage section="rent" />} />
    <Route path="/buy/search/" element={<SearchResultsPage section="sale" />} />
    <Route path="*" element={<HomePage />} />
  </Routes>;
}

import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpLeft, ChevronLeft, Search, ShieldCheck, MessageCircle, CalendarCheck } from "lucide-react";
import { api } from "../lib/api";
import { listOf, sectionOf, SECTIONS, type ApiList, type City, type Property, type PropertyType, type Section } from "../lib/types";
import { faNum } from "../lib/format";
import { Eyebrow, Page } from "../components/Layout";
import SearchBar, { SectionTabs } from "../components/SearchBar";
import PropertyCard, { CardSkeleton } from "../components/PropertyCard";
import DiamondFrame from "../components/DiamondFrame";

const HERO = "/photos/hero/01-openverse-236348f6.jpg";
const SECTION_PHOTO: Record<Section, string> = { short_stay: "/photos/forest/01-openverse-599af4d9.jpg", rent: "/photos/city/01-openverse-c6b1bca4.jpg", sale: "/photos/city/03-openverse-26ce0740.jpg" };
const CITY_PHOTOS = ["/photos/sea/01-openverse-7a5b6ded.jpg", "/photos/forest/01-openverse-599af4d9.jpg", "/photos/city/01-openverse-c6b1bca4.jpg", "/photos/city/03-openverse-26ce0740.jpg"];

function SectionHead({ n, eyebrow, title, text, href, cta = "مشاهده همه" }: { n: number; eyebrow: string; title: string; text?: string; href?: string; cta?: string }) {
  return <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div><Eyebrow label={eyebrow} n={n} /><h2 className="mt-3 text-[1.65rem] font-semibold leading-[1.4] md:text-[2.25rem]">{title}</h2>{text && <p className="mt-2 max-w-xl text-sm leading-7 text-muted">{text}</p>}</div>
    {href && <Link to={href} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 text-[13px] font-medium transition hover:bg-surface-alt">{cta}<ChevronLeft size={15} /></Link>}
  </div>;
}
const Card = ({ children, id, className = "" }: { children: React.ReactNode; id?: string; className?: string }) =>
  <section id={id} className={`mt-4 rounded-xl2 bg-surface p-6 md:mt-5 md:p-12 ${className}`}>{children}</section>;

export default function HomePage() {
  const navigate = useNavigate();
  const [section, setSection] = useState<Section>("short_stay");
  const [tab, setTab] = useState<Section>("short_stay");
  const [props, setProps] = useState<Record<Section, Property[]>>({ short_stay: [], rent: [], sale: [] });
  const [cities, setCities] = useState<City[]>([]);
  const [types, setTypes] = useState<PropertyType[]>([]);
  const [loading, setLoading] = useState(true);
  const [down, setDown] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      ...SECTIONS.map((s) => api<ApiList<Property>>(`/properties/?section=${s.key}&ordering=-published_at`)),
      api<ApiList<City>>("/locations/cities/"), api<ApiList<PropertyType>>("/catalog/property-types/"),
    ]).then((r) => {
      if (!alive) return;
      const next: Record<Section, Property[]> = { short_stay: [], rent: [], sale: [] };
      SECTIONS.forEach((s, i) => { const x = r[i]; if (x.status === "fulfilled") next[s.key] = listOf(x.value as ApiList<Property>); });
      setProps(next);
      if (r[3].status === "fulfilled") setCities(listOf((r[3] as PromiseFulfilledResult<ApiList<City>>).value));
      if (r[4].status === "fulfilled") setTypes(listOf((r[4] as PromiseFulfilledResult<ApiList<PropertyType>>).value));
      setDown(r.every((x) => x.status === "rejected"));
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const all = useMemo(() => [...props.short_stay, ...props.rent, ...props.sale], [props]);
  const destinations = useMemo(() => {
    const count = new Map<string, number>();
    all.forEach((p) => count.set(String(p.city), (count.get(String(p.city)) || 0) + 1));
    return cities.filter((c) => count.has(String(c.id))).map((c) => ({ ...c, count: count.get(String(c.id)) || 0 })).sort((a, b) => b.count - a.count).slice(0, 4);
  }, [all, cities]);
  const sectionTypes = types.filter((t) => !t.applicable_sections.length || t.applicable_sections.includes(section));
  const cfgTab = sectionOf(tab);

  function go(p: URLSearchParams) { navigate(sectionOf(section).searchPath + (p.toString() ? "?" + p.toString() : "")); }

  return (
    <Page overHero>
      <main className="mx-auto max-w-[1280px] px-3 md:px-6">
        {/* 1 — hero */}
        <section className="pt-3 md:pt-4">
          <div className="relative z-20 isolate flex min-h-[640px] flex-col justify-end rounded-xl2 bg-ink md:min-h-[720px]">
            <div className="absolute inset-0 -z-10 overflow-hidden rounded-xl2" aria-hidden>
              <img src={HERO} alt="" fetchPriority="high" className="size-full animate-[heroZoom_24s_ease-out_forwards] object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-black/25" />
            </div>
            <div className="px-5 pb-6 pt-28 text-white md:px-12 md:pb-12 md:pt-36">
              <p className="mb-5 max-w-md text-sm leading-7 text-white/85">اقامتگاه، خانه و ملک مناسب‌ات را با اطلاعات شفاف پیدا کن؛ از سفر چندروزه تا خانه‌ای برای ماندن.</p>
              <h1 className="max-w-4xl text-[2.4rem] font-semibold leading-[1.35] md:text-[4.2rem] md:leading-[1.3]">جای خوبت را پیدا کن، <span className="text-primary">خاطره بساز.</span></h1>
              <div className="mt-8"><SectionTabs value={section} onChange={setSection} dark /></div>
              <SearchBar key={section} section={section} cities={cities} types={sectionTypes} onSubmit={go} dropUp className="mt-3 text-ink" />
            </div>
          </div>
        </section>

        {down && <div role="status" className="mt-4 rounded-lg2 bg-surface px-6 py-4 text-sm text-muted">ارتباط با سرویس دریافت اطلاعات برقرار نشد؛ لطفاً کمی بعد دوباره تلاش کن.</div>}

        {/* 2 — latest */}
        <Card>
          <SectionHead n={1} eyebrow="تازه‌ها" title="تازه‌ترین ملک‌های عموویلا" text="ملک‌های فعال و منتشرشده؛ هر بخش قوانین و مسیر خودش را دارد." href={cfgTab.path} />
          <div role="tablist" aria-label="بخش ملک" className="mb-7 flex gap-2 overflow-x-auto pb-1">
            {SECTIONS.map((s) => <button key={s.key} role="tab" aria-selected={tab === s.key} onClick={() => setTab(s.key)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-5 text-[13px] font-medium transition ${tab === s.key ? "border-ink bg-ink text-white" : "border-line hover:bg-surface-alt"}`}><s.icon size={16} />{s.title}</button>)}
          </div>
          {loading ? <CardSkeleton /> : props[tab].length
            ? <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">{props[tab].slice(0, 4).map((p) => <PropertyCard key={p.id} property={p} />)}</div>
            : <div className="rounded-lg2 border border-dashed border-line bg-surface-alt/60 px-6 py-12 text-center"><p className="text-sm font-semibold">هنوز ملکی در بخش «{cfgTab.title}» منتشر نشده است.</p><p className="mt-2 text-xs text-muted">با انتشار ملک توسط ادمین، این قسمت خودکار پر می‌شود.</p></div>}
        </Card>

        {/* 3 — about / diamond */}
        <Card id="about" className="overflow-hidden">
          <div className="grid items-center gap-10 md:grid-cols-[1fr_.9fr] md:gap-16">
            <div>
              <Eyebrow label="درباره" n={2} />
              <h2 className="mt-3 text-[1.65rem] font-semibold leading-[1.5] md:text-[2.25rem]">خانه‌ای که انتخاب می‌کنی، با خیال راحت.</h2>
              <p className="mt-4 max-w-lg text-sm leading-8 text-muted">عموویلا یک پلتفرم مدیریت‌شده است: ملک‌ها را مجموعه ثبت و بررسی می‌کند و تو در هر مرحله می‌توانی با چت یا تماس با ما در ارتباط باشی.</p>
              <ul className="mt-7 space-y-3">
                {[[ShieldCheck, "ملک‌ها فقط توسط تیم عموویلا ثبت می‌شوند"], [CalendarCheck, "اقامت کوتاه‌مدت: رزرو و پرداخت آنلاین"], [MessageCircle, "رهن، اجاره و خرید: درخواست بازدید و گفتگو با مجموعه"]].map(([Icon, t]) => {
                  const I = Icon as typeof ShieldCheck; return <li key={t as string} className="flex items-center gap-3 text-sm"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft"><I size={18} /></span>{t as string}</li>; })}
              </ul>
              <Link to="/short-stay/" className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold transition hover:bg-primary-hover">شروع جست‌وجو <ArrowLeft size={16} /></Link>
            </div>
            <DiamondFrame src="/photos/city/01-openverse-c6b1bca4.jpg" alt="نمای ساختمان" className="mx-auto w-full max-w-[420px]">
              <span className="absolute -bottom-2 start-0 max-w-[190px] rounded-lg2 bg-surface p-4 text-[13px] leading-6 shadow-float">تبدیل خانه به <b>خاطره</b>؛ انتخاب شفاف، رزرو آسان.</span>
            </DiamondFrame>
          </div>
        </Card>

        {/* 4 — destinations */}
        <Card id="destinations">
          <SectionHead n={3} eyebrow="مقصدها" title="مقصدهایی برای کشف" text="فقط شهرهایی که ادمین فعال کرده و ملک فعال دارند." />
          {destinations.length
            ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{destinations.map((c, i) => (
              <Link key={c.id} to={`/destinations/${c.slug}/`} className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-lg2 bg-surface-alt p-5">
                <img src={c.cover_image_url || CITY_PHOTOS[i % CITY_PHOTOS.length]} alt={c.name} loading="lazy" className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" aria-hidden />
                <span className="absolute end-3 top-3 rounded-full bg-primary px-3 py-1.5 text-[12px] font-semibold">{faNum(c.count)} ملک</span>
                <span className="relative flex items-center justify-between text-lg font-semibold text-white">{c.name}<span className="grid size-10 place-items-center rounded-full bg-white text-ink transition group-hover:bg-primary"><ArrowUpLeft size={18} /></span></span>
              </Link>))}</div>
            : <div className="rounded-lg2 border border-dashed border-line bg-surface-alt/60 px-6 py-12 text-center text-sm text-muted">{loading ? "در حال دریافت مقصدها..." : "هنوز مقصدی با ملک فعال برای نمایش وجود ندارد."}</div>}
        </Card>

        {/* 5 — three entries */}
        <Card>
          <SectionHead n={4} eyebrow="شروع" title="از کجا شروع کنیم؟" text="هر بخش، تجربه و فرم جست‌وجوی مخصوص خودش را دارد." />
          <div className="grid gap-4 md:grid-cols-3">
            {SECTIONS.map((s) => (
              <Link key={s.key} to={s.path} className="group relative isolate flex min-h-[340px] flex-col justify-between overflow-hidden rounded-lg2 p-6 text-white">
                <img src={SECTION_PHOTO[s.key]} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/10" aria-hidden />
                <span className="grid size-11 place-items-center rounded-full bg-white/90 text-ink"><s.icon size={20} /></span>
                <div>
                  <p className="text-[12px] text-white/80">{s.subtitle}</p>
                  <h3 className="mt-1 text-2xl font-semibold">{s.title}</h3>
                  <p className="mt-2 text-[13px] leading-7 text-white/80">{s.description}</p>
                  <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[13px] font-semibold text-ink transition group-hover:bg-primary-hover">مشاهده بخش <ArrowUpLeft size={15} /></span>
                </div>
              </Link>))}
          </div>
        </Card>

        {/* 6 — CTA */}
        <section className="mt-4 md:mt-5">
          <div className="flex flex-col justify-between gap-8 rounded-xl2 bg-ink p-8 text-white md:flex-row md:items-center md:p-14">
            <div><span className="inline-flex items-center gap-2 text-xs font-medium text-primary"><Search size={15} />همین حالا</span>
              <h2 className="mt-4 max-w-xl text-2xl font-semibold leading-[1.6] md:text-[2rem]">برای پیدا کردن جای بعدی‌ات، از همین‌جا شروع کن.</h2>
              <p className="mt-3 max-w-lg text-sm leading-7 text-white/60">با حساب کاربری رزرو و پیگیری درخواست‌ها، علاقه‌مندی‌ها و گفتگو با مجموعه یک‌جا در دسترس توست.</p></div>
            <Link to="/account" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 rounded-full bg-primary px-8 text-sm font-semibold text-ink transition hover:bg-primary-hover">ورود / ثبت‌نام <ArrowUpLeft size={17} /></Link>
          </div>
        </section>
      </main>
    </Page>
  );
}

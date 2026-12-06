import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpLeft, CalendarCheck, ChevronLeft, ChevronRight, MessageCircle, Pause, Play, Search, ShieldCheck } from "lucide-react";
import { api } from "../lib/api";
import { listOf, sectionOf, SECTIONS, type ApiList, type City, type HomeContent, type HomeSection, type HomeSlide, type Property, type PropertyType, type Section } from "../lib/types";
import { faNum } from "../lib/format";
import { Eyebrow, Page } from "../components/Layout";
import SearchBar, { SectionTabs } from "../components/SearchBar";
import PropertyCard, { CardSkeleton } from "../components/PropertyCard";
import DiamondFrame from "../components/DiamondFrame";

const HERO = "/photos/hero/01-openverse-236348f6.jpg";
const SECTION_PHOTO: Record<Section, string> = { short_stay: "/photos/forest/01-openverse-599af4d9.jpg", rent: "/photos/city/01-openverse-c6b1bca4.jpg", sale: "/photos/city/03-openverse-26ce0740.jpg" };
const CITY_PHOTOS = ["/photos/sea/01-openverse-7a5b6ded.jpg", "/photos/forest/01-openverse-599af4d9.jpg", "/photos/city/01-openverse-c6b1bca4.jpg", "/photos/city/03-openverse-26ce0740.jpg"];
// Used until the admin defines sections, and whenever the content API is unreachable.
const DEFAULT_SECTIONS: HomeSection[] = [
  { id: -1, section_type: "latest_properties", title: "تازه‌ترین ملک‌های عموویلا", subtitle: "ملک‌های فعال و منتشرشده؛ هر بخش قوانین و مسیر خودش را دارد.", configuration: {}, see_all_url: "" },
  { id: -2, section_type: "about", title: "", subtitle: "", configuration: {}, see_all_url: "" },
  { id: -3, section_type: "popular_destinations", title: "مقصدهایی برای کشف", subtitle: "", configuration: {}, see_all_url: "" },
  { id: -4, section_type: "section_entries", title: "از کجا شروع کنیم؟", subtitle: "هر بخش، تجربه و فرم جست‌وجوی مخصوص خودش را دارد.", configuration: {}, see_all_url: "" },
  { id: -5, section_type: "cta", title: "", subtitle: "", configuration: {}, see_all_url: "" },
];

function Anchor({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  return /^https?:\/\//.test(to) ? <a href={to} className={className}>{children}</a> : <Link to={to} className={className}>{children}</Link>;
}
function SectionHead({ n, eyebrow, title, text, href, cta = "مشاهده همه" }: { n: number; eyebrow: string; title: string; text?: string; href?: string; cta?: string }) {
  return <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div><Eyebrow label={eyebrow} n={n} /><h2 className="mt-3 text-[1.65rem] font-semibold leading-[1.4] md:text-[2.25rem]">{title}</h2>{text && <p className="mt-2 max-w-xl text-sm leading-7 text-muted">{text}</p>}</div>
    {href && <Anchor to={href} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 text-[13px] font-medium transition hover:bg-surface-alt">{cta}<ChevronLeft size={15} /></Anchor>}
  </div>;
}
const Card = ({ children, id, className = "" }: { children: ReactNode; id?: string; className?: string }) =>
  <section id={id} className={`mt-4 rounded-xl2 bg-surface p-6 md:mt-5 md:p-12 ${className}`}>{children}</section>;
const Placeholder = ({ children }: { children: ReactNode }) => <div className="rounded-lg2 border border-dashed border-line bg-surface-alt/60 px-6 py-12 text-center text-sm text-muted">{children}</div>;

/** Slider state shared by the backdrop (images) and the controls (which must sit above the hero content to be clickable). */
function useSlider(n: number) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useRef(typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (n < 2 || paused || reduced.current) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6500);
    return () => clearInterval(t);
  }, [n, paused]);
  useEffect(() => { if (i >= n) setI(0); }, [n, i]);
  return { i: n ? Math.min(i, n - 1) : 0, setI, paused, setPaused, n };
}
type Slider = ReturnType<typeof useSlider>;

function HeroBackdrop({ slides, slider }: { slides: HomeSlide[]; slider: Slider }) {
  if (!slides.length) return <img src={HERO} alt="" fetchPriority="high" className="size-full animate-[heroZoom_24s_ease-out_forwards] object-cover" />;
  return <>{slides.map((s, k) => <img key={s.id} src={s.image_url} alt="" loading={k === 0 ? "eager" : "lazy"} className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${k === slider.i ? "opacity-100" : "opacity-0"}`} />)}</>;
}

/** Caption + prev/pause/next/dots. Pauses on hover/focus and (via the hook) for prefers-reduced-motion. */
function HeroControls({ slides, slider }: { slides: HomeSlide[]; slider: Slider }) {
  const { i, setI, paused, setPaused, n } = slider;
  if (!n) return null;
  const cur = slides[i];
  return (
    <div className="absolute inset-x-0 top-[88px] z-10 flex items-start justify-between gap-3 px-5 md:top-[104px] md:px-12" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="max-w-sm rounded-lg2 bg-black/35 p-4 text-white backdrop-blur" aria-live="polite">
        {cur.title && <p className="text-[15px] font-semibold">{cur.title}</p>}
        {cur.description && <p className="mt-1 text-[12px] leading-6 text-white/85">{cur.description}</p>}
        {cur.target_url && <Anchor to={cur.target_url} className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[12px] font-semibold text-ink">مشاهده <ArrowUpLeft size={14} /></Anchor>}
      </div>
      {n > 1 && <div className="flex items-center gap-1.5 rounded-full bg-black/35 p-1.5 text-white backdrop-blur" role="group" aria-label="کنترل اسلایدر">
        <button aria-label="اسلاید قبلی" onClick={() => setI((i - 1 + n) % n)} className="grid size-9 place-items-center rounded-full hover:bg-white/20"><ChevronRight size={17} /></button>
        <button aria-label={paused ? "ادامهٔ پخش خودکار" : "توقف پخش خودکار"} onClick={() => setPaused(!paused)} className="grid size-9 place-items-center rounded-full hover:bg-white/20">{paused ? <Play size={15} /> : <Pause size={15} />}</button>
        <span className="flex gap-1 px-1">{slides.map((s, k) => <button key={s.id} aria-label={`اسلاید ${faNum(k + 1)}`} aria-current={k === i} onClick={() => setI(k)} className={`h-2 rounded-full transition-all ${k === i ? "w-5 bg-primary" : "w-2 bg-white/60"}`} />)}</span>
        <button aria-label="اسلاید بعدی" onClick={() => setI((i + 1) % n)} className="grid size-9 place-items-center rounded-full hover:bg-white/20"><ChevronLeft size={17} /></button>
      </div>}
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [section, setSection] = useState<Section>("short_stay");
  const [tab, setTab] = useState<Section>("short_stay");
  const [props, setProps] = useState<Record<Section, Property[]>>({ short_stay: [], rent: [], sale: [] });
  const [cities, setCities] = useState<City[]>([]);
  const [types, setTypes] = useState<PropertyType[]>([]);
  const [content, setContent] = useState<HomeContent>({ slides: [], sections: [] });
  const [loading, setLoading] = useState(true);
  const [down, setDown] = useState(false);
  const slider = useSlider(content.slides.length);

  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      ...SECTIONS.map((s) => api<ApiList<Property>>(`/properties/?section=${s.key}&ordering=-published_at`)),
      api<ApiList<City>>("/locations/cities/"), api<ApiList<PropertyType>>("/catalog/property-types/"), api<HomeContent>("/home/"),
    ]).then((r) => {
      if (!alive) return;
      const next: Record<Section, Property[]> = { short_stay: [], rent: [], sale: [] };
      SECTIONS.forEach((s, i) => { const x = r[i]; if (x.status === "fulfilled") next[s.key] = listOf(x.value as ApiList<Property>); });
      setProps(next);
      if (r[3].status === "fulfilled") setCities(listOf((r[3] as PromiseFulfilledResult<ApiList<City>>).value));
      if (r[4].status === "fulfilled") setTypes(listOf((r[4] as PromiseFulfilledResult<ApiList<PropertyType>>).value));
      if (r[5].status === "fulfilled") setContent((r[5] as PromiseFulfilledResult<HomeContent>).value);
      setDown(r.slice(0, 5).every((x) => x.status === "rejected"));
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  const all = useMemo(() => [...props.short_stay, ...props.rent, ...props.sale], [props]);
  const counts = useMemo(() => { const m = new Map<string, number>(); all.forEach((p) => m.set(String(p.city), (m.get(String(p.city)) || 0) + 1)); return m; }, [all]);
  const sectionTypes = types.filter((t) => !t.applicable_sections.length || t.applicable_sections.includes(section));
  const sections = content.sections.length ? content.sections : DEFAULT_SECTIONS;
  const go = (p: URLSearchParams) => navigate(sectionOf(section).searchPath + (p.toString() ? "?" + p.toString() : ""));

  function renderSection(s: HomeSection, n: number) {
    const limit = s.configuration.limit;
    switch (s.section_type) {
      case "latest_properties":
      case "featured_properties": {
        const fixed = (s.configuration.section || "") as Section | "";
        const featured = s.section_type === "featured_properties";
        const current: Section = fixed || tab;
        const items = (featured ? all.filter((p) => p.is_featured && (!fixed || p.section_type === fixed)) : props[current]).slice(0, limit ?? 4);
        const cfg = sectionOf(current);
        return <Card key={s.id}>
          <SectionHead n={n} eyebrow={featured ? "ویژه" : "تازه‌ها"} title={s.title || (featured ? "ملک‌های ویژه" : "تازه‌ترین ملک‌های عموویلا")} text={s.subtitle} href={s.see_all_url || (featured ? undefined : cfg.path)} />
          {!fixed && !featured && <div role="tablist" aria-label="بخش ملک" className="mb-7 flex gap-2 overflow-x-auto pb-1">
            {SECTIONS.map((x) => <button key={x.key} role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-5 text-[13px] font-medium transition ${tab === x.key ? "border-ink bg-ink text-white" : "border-line hover:bg-surface-alt"}`}><x.icon size={16} />{x.title}</button>)}</div>}
          {loading ? <CardSkeleton /> : items.length
            ? <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">{items.map((p) => <PropertyCard key={p.id} property={p} showSection={featured} />)}</div>
            : <Placeholder><p className="font-semibold text-ink">{featured ? "هنوز ملک ویژه‌ای انتخاب نشده است." : `هنوز ملکی در بخش «${cfg.title}» منتشر نشده است.`}</p><p className="mt-2 text-xs">با انتشار ملک توسط ادمین، این قسمت خودکار پر می‌شود.</p></Placeholder>}
        </Card>;
      }
      case "about":
        return <Card key={s.id} id="about" className="overflow-hidden">
          <div className="grid items-center gap-10 md:grid-cols-[1fr_.9fr] md:gap-16">
            <div>
              <Eyebrow label="درباره" n={n} />
              <h2 className="mt-3 text-[1.65rem] font-semibold leading-[1.5] md:text-[2.25rem]">{s.title || "خانه‌ای که انتخاب می‌کنی، با خیال راحت."}</h2>
              <p className="mt-4 max-w-lg text-sm leading-8 text-muted">{s.subtitle || "عموویلا یک پلتفرم مدیریت‌شده است: ملک‌ها را مجموعه ثبت و بررسی می‌کند و تو در هر مرحله می‌توانی با چت یا تماس با ما در ارتباط باشی."}</p>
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
        </Card>;
      case "popular_destinations": {
        const flagged = cities.filter((c) => c.show_on_home);
        const picked = (flagged.length ? flagged : cities.filter((c) => counts.has(String(c.id)))).slice(0, limit ?? 4);
        return <Card key={s.id} id="destinations">
          <SectionHead n={n} eyebrow="مقصدها" title={s.title || "مقصدهایی برای کشف"} text={s.subtitle || "فقط شهرهایی که ادمین فعال کرده است."} href={s.see_all_url || undefined} />
          {picked.length
            ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{picked.map((c, i) => (
              <Link key={c.id} to={`${SECTIONS[0].searchPath}?city=${c.slug}`} className="group relative isolate flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-lg2 bg-surface-alt p-5">
                <img src={c.cover_image_url || CITY_PHOTOS[i % CITY_PHOTOS.length]} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/10 to-transparent" aria-hidden />
                <span className="absolute end-3 top-3 rounded-full bg-primary px-3 py-1.5 text-[12px] font-semibold">{faNum(counts.get(String(c.id)) || 0)} ملک</span>
                <span className="relative flex items-center justify-between text-lg font-semibold text-white">{c.name}<span className="grid size-10 place-items-center rounded-full bg-white text-ink transition group-hover:bg-primary"><ArrowUpLeft size={18} /></span></span>
              </Link>))}</div>
            : <Placeholder>{loading ? "در حال دریافت مقصدها..." : "هنوز مقصدی برای نمایش انتخاب نشده است."}</Placeholder>}
        </Card>;
      }
      case "section_entries":
        return <Card key={s.id}>
          <SectionHead n={n} eyebrow="شروع" title={s.title || "از کجا شروع کنیم؟"} text={s.subtitle} />
          <div className="grid gap-4 md:grid-cols-3">
            {SECTIONS.map((x) => (
              <Link key={x.key} to={x.path} className="group relative isolate flex min-h-[340px] flex-col justify-between overflow-hidden rounded-lg2 p-6 text-white">
                <img src={SECTION_PHOTO[x.key]} alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/10" aria-hidden />
                <span className="grid size-11 place-items-center rounded-full bg-white/90 text-ink"><x.icon size={20} /></span>
                <div>
                  <p className="text-[12px] text-white/80">{x.subtitle}</p>
                  <h3 className="mt-1 text-2xl font-semibold">{x.title}</h3>
                  <p className="mt-2 text-[13px] leading-7 text-white/80">{x.description}</p>
                  <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[13px] font-semibold text-ink transition group-hover:bg-primary-hover">مشاهده بخش <ArrowUpLeft size={15} /></span>
                </div>
              </Link>))}
          </div>
        </Card>;
      case "cta":
        return <section key={s.id} className="mt-4 md:mt-5">
          <div className="flex flex-col justify-between gap-8 rounded-xl2 bg-ink p-8 text-white md:flex-row md:items-center md:p-14">
            <div><span className="inline-flex items-center gap-2 text-xs font-medium text-primary"><Search size={15} />همین حالا</span>
              <h2 className="mt-4 max-w-xl text-2xl font-semibold leading-[1.6] md:text-[2rem]">{s.title || "برای پیدا کردن جای بعدی‌ات، از همین‌جا شروع کن."}</h2>
              <p className="mt-3 max-w-lg text-sm leading-7 text-white/60">{s.subtitle || "با حساب کاربری رزرو و پیگیری درخواست‌ها، علاقه‌مندی‌ها و گفتگو با مجموعه یک‌جا در دسترس توست."}</p></div>
            <Anchor to={s.configuration.button_url || "/account"} className="inline-flex min-h-12 shrink-0 items-center justify-center gap-3 rounded-full bg-primary px-8 text-sm font-semibold text-ink transition hover:bg-primary-hover">{s.configuration.button_label || "ورود / ثبت‌نام"} <ArrowUpLeft size={17} /></Anchor>
          </div>
        </section>;
    }
  }

  return (
    <Page overHero>
      <main className="mx-auto max-w-[1280px] px-3 md:px-6">
        <section className="pt-3 md:pt-4">
          <div className="relative z-20 isolate flex min-h-[640px] flex-col justify-end rounded-xl2 bg-ink md:min-h-[720px]">
            <div className="absolute inset-0 -z-10 overflow-hidden rounded-xl2">
              <HeroBackdrop slides={content.slides} slider={slider} />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-black/25" />
            </div>
            <HeroControls slides={content.slides} slider={slider} />
            <div className="pointer-events-none px-5 pb-6 pt-28 text-white md:px-12 md:pb-12 md:pt-36 [&>*]:pointer-events-auto">
              <p className="mb-5 max-w-md text-sm leading-7 text-white/85">اقامتگاه، خانه و ملک مناسب‌ات را با اطلاعات شفاف پیدا کن؛ از سفر چندروزه تا خانه‌ای برای ماندن.</p>
              <h1 className="max-w-4xl text-[2.4rem] font-semibold leading-[1.35] md:text-[4.2rem] md:leading-[1.3]">جای خوبت را پیدا کن، <span className="text-primary">خاطره بساز.</span></h1>
              <div className="mt-8"><SectionTabs value={section} onChange={setSection} dark /></div>
              <SearchBar key={section} section={section} cities={cities} types={sectionTypes} onSubmit={go} dropUp className="mt-3 text-ink" />
            </div>
          </div>
        </section>
        {down && <div role="status" className="mt-4 rounded-lg2 bg-surface px-6 py-4 text-sm text-muted">ارتباط با سرویس دریافت اطلاعات برقرار نشد؛ لطفاً کمی بعد دوباره تلاش کن.</div>}
        {sections.map((s, i) => renderSection(s, i + 1))}
      </main>
    </Page>
  );
}

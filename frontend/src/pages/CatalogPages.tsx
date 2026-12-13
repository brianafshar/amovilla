import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpLeft, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { api } from "../lib/api";
import { listOf, priceOf, sectionOf, type ApiList, type City, type Property, type PropertyType, type Section } from "../lib/types";
import { faNum, toman } from "../lib/format";
import { diffNights, formatFa } from "../lib/dates";
import { Eyebrow, Page } from "../components/Layout";
import SearchBar from "../components/SearchBar";
import PropertyCard, { CardSkeleton } from "../components/PropertyCard";
import { Carousel, Reveal, useParallax } from "../components/motion";

export type { Section };
const HERO_PHOTO: Record<Section, string> = { short_stay: "/photos/forest/01-openverse-599af4d9.jpg", rent: "/photos/city/01-openverse-c6b1bca4.jpg", sale: "/photos/city/03-openverse-26ce0740.jpg" };
const HIGHLIGHTS: Record<Section, string[]> = {
  short_stay: ["ویلا و اقامتگاه", "انتخاب بر اساس مقصد و تاریخ", "رزرو و پرداخت آنلاین"],
  rent: ["شرایط مالی شفاف", "موقعیت و مشخصات ملک", "درخواست بازدید"],
  sale: ["مشخصات قابل بررسی", "موقعیت ملک", "درخواست بازدید"],
};

function useLookups(section: Section) {
  const [cities, setCities] = useState<City[]>([]);
  const [types, setTypes] = useState<PropertyType[]>([]);
  useEffect(() => {
    let alive = true;
    Promise.all([api<ApiList<City>>("/locations/cities/"), api<ApiList<PropertyType>>("/catalog/property-types/")]).then(([c, t]) => {
      if (!alive) return;
      setCities(listOf(c));
      setTypes(listOf(t).filter((x) => !x.applicable_sections.length || x.applicable_sections.includes(section)));
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [section]);
  return { cities, types };
}

const Empty = ({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) =>
  <div className="rounded-lg2 border border-dashed border-line bg-surface-alt/60 px-6 py-14 text-center"><Search size={26} className="mx-auto text-muted" /><h3 className="mt-4 text-base font-semibold">{title}</h3><p className="mt-2 text-sm text-muted">{text}</p>{action}</div>;

export function SectionLandingPage({ section }: { section: Section }) {
  const cfg = sectionOf(section);
  const navigate = useNavigate();
  const { cities, types } = useLookups(section);
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true; setLoading(true);
    api<ApiList<Property>>(`/properties/?section=${section}&ordering=-published_at`).then((v) => { if (alive) setItems(listOf(v)); }).catch(() => undefined).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [section]);
  const featured = items.filter((p) => p.is_featured);
  const parallax = useParallax(0.2);
  const go = (p: URLSearchParams) => navigate(cfg.searchPath + (p.toString() ? "?" + p.toString() : ""));

  return (
    <Page overHero>
      <main className="mx-auto max-w-[1280px] px-3 md:px-6">
        <section className="pt-3 md:pt-4">
          <div className="relative z-20 isolate flex min-h-[560px] flex-col justify-end rounded-xl2 bg-ink md:min-h-[600px]">
            <div className="absolute inset-0 -z-10 overflow-hidden rounded-xl2" aria-hidden>
              <div ref={parallax} className="absolute inset-0 will-change-transform"><img src={HERO_PHOTO[section]} alt="" fetchPriority="high" className="size-full object-cover" /></div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/30" />
            </div>
            <div className="px-5 pb-6 pt-28 text-white md:px-12 md:pb-12 md:pt-36">
              <div className="mb-5 flex flex-wrap gap-2">{HIGHLIGHTS[section].map((h) => <span key={h} className="rounded-full bg-white/15 px-4 py-1.5 text-[12px] backdrop-blur">{h}</span>)}</div>
              <h1 className="max-w-2xl text-[2.2rem] font-semibold leading-[1.4] md:text-[3.6rem]">{cfg.title}<span className="text-primary">.</span></h1>
              <p className="mt-3 max-w-xl text-sm leading-8 text-white/85">{cfg.description}</p>
              <SearchBar section={section} cities={cities} types={types} onSubmit={go} dropUp dock className="mt-8 text-ink" />
            </div>
          </div>
        </section>

        {types.length > 0 && <Reveal as="section" className="mt-4 rounded-xl2 bg-surface p-6 md:mt-5 md:p-12">
          <Eyebrow label="دسته‌بندی" n={1} /><h2 className="mt-3 text-[1.65rem] font-semibold md:text-[2rem]">بر اساس نوع ملک</h2>
          <div className="mt-6 flex flex-wrap gap-2">{types.map((t) => <button key={t.id} onClick={() => go(new URLSearchParams({ property_type: t.slug }))}
            className="min-h-11 rounded-full border border-line bg-surface-alt px-5 text-[13px] font-medium transition hover:border-ink hover:bg-primary">{t.name}</button>)}</div>
        </Reveal>}

        {featured.length > 0 && <Reveal as="section" className="mt-4 rounded-xl2 bg-surface p-6 md:mt-5 md:p-12">
          <Eyebrow label="ویژه" n={2} /><h2 className="mb-8 mt-3 text-[1.65rem] font-semibold md:text-[2rem]">انتخاب‌های ویژه</h2>
          <Carousel label="انتخاب‌های ویژه">{featured.slice(0, 8).map((p) => <PropertyCard key={p.id} property={p} />)}</Carousel>
        </Reveal>}

        <Reveal as="section" className="mt-4 rounded-xl2 bg-surface p-6 md:mt-5 md:p-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div><Eyebrow label="تازه‌ها" n={featured.length ? 3 : 2} /><h2 className="mt-3 text-[1.65rem] font-semibold md:text-[2rem]">تازه‌ترین {cfg.title}</h2><p className="mt-2 text-sm text-muted">ملک‌های فعال و منتشرشده در این بخش</p></div>
            <Link to={cfg.searchPath} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 text-[13px] font-medium hover:bg-surface-alt">مشاهده همه <ChevronLeft size={15} /></Link>
          </div>
          {loading ? <CardSkeleton n={8} /> : items.length
            ? <Carousel label={`تازه‌ترین ${cfg.title}`}>{items.slice(0, 12).map((p) => <PropertyCard key={p.id} property={p} />)}</Carousel>
            : <Empty title="در حال حاضر ملکی در این بخش منتشر نشده است." text="با انتشار ملک توسط ادمین، این قسمت پر می‌شود." />}
        </Reveal>

        <section className="mt-4 md:mt-5">
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl2 bg-ink p-8 text-white md:flex-row md:items-center md:p-12">
            <div><h2 className="text-2xl font-semibold">برای انتخاب بعدی آماده‌ای؟</h2><p className="mt-2 max-w-md text-sm leading-7 text-white/65">{cfg.subtitle}</p></div>
            <button onClick={() => go(new URLSearchParams())} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-ink hover:bg-primary-hover">شروع جست‌وجو <ArrowUpLeft size={16} /></button>
          </div>
        </section>
      </main>
    </Page>
  );
}

const SORTS = [["newest", "جدیدترین"], ["price_low", "ارزان‌ترین"], ["price_high", "گران‌ترین"]] as const;
const PAGE_SIZE = 12;

export function SearchResultsPage({ section }: { section: Section }) {
  const cfg = sectionOf(section);
  const [sp, setSp] = useSearchParams();
  const { cities, types } = useLookups(section);
  const [items, setItems] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const sort = sp.get("sort") || "newest";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const qKey = sp.toString();

  useEffect(() => {
    let alive = true; setLoading(true); setError(false);
    const p = new URLSearchParams({ section });
    ["city", "property_type", "min_price", "max_price", "search", "check_in", "check_out", "guests"].forEach((k) => { const v = sp.get(k); if (v) p.set(k, v); });
    api<ApiList<Property>>("/properties/?" + p.toString()).then((v) => { if (alive) { setItems(listOf(v)); setLoading(false); } }).catch(() => { if (alive) { setError(true); setLoading(false); } });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, qKey.replace(/(&|^)(page|sort)=[^&]*/g, "")]);

  const sorted = useMemo(() => {
    const a = [...items];
    if (sort === "price_low") a.sort((x, y) => (priceOf(x) ?? Infinity) - (priceOf(y) ?? Infinity));
    else if (sort === "price_high") a.sort((x, y) => (priceOf(y) ?? -1) - (priceOf(x) ?? -1));
    else a.sort((x, y) => (y.published_at || "").localeCompare(x.published_at || ""));
    return a;
  }, [items, sort]);
  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const cur = Math.min(page, pageCount);
  const visible = sorted.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  const update = (mut: (p: URLSearchParams) => void) => { const p = new URLSearchParams(sp); mut(p); setSp(p); };
  const chips: { label: string; clear: (p: URLSearchParams) => void }[] = [];
  const cityName = cities.find((c) => c.slug === sp.get("city"))?.name;
  if (sp.get("city")) chips.push({ label: cityName || sp.get("city")!, clear: (p) => p.delete("city") });
  if (sp.get("search")) chips.push({ label: `«${sp.get("search")}»`, clear: (p) => p.delete("search") });
  const tName = types.find((t) => t.slug === sp.get("property_type"))?.name;
  if (sp.get("property_type")) chips.push({ label: tName || sp.get("property_type")!, clear: (p) => p.delete("property_type") });
  if (sp.get("check_in") && sp.get("check_out")) chips.push({ label: `${formatFa(sp.get("check_in")!)} تا ${formatFa(sp.get("check_out")!)} · ${faNum(diffNights(sp.get("check_in")!, sp.get("check_out")!))} شب`, clear: (p) => { p.delete("check_in"); p.delete("check_out"); } });
  if (sp.get("guests") && section === "short_stay" && (sp.get("check_in") || Number(sp.get("guests")) !== 2)) chips.push({ label: `${faNum(sp.get("guests")!)} نفر`, clear: (p) => p.delete("guests") });
  if (sp.get("min_price")) chips.push({ label: `از ${toman(Number(sp.get("min_price")))}`, clear: (p) => p.delete("min_price") });
  if (sp.get("max_price")) chips.push({ label: `تا ${toman(Number(sp.get("max_price")))}`, clear: (p) => p.delete("max_price") });

  return (
    <Page>
      <main className="mx-auto max-w-[1280px] px-3 pb-4 pt-5 md:px-6">
        <section className="rounded-xl2 bg-surface p-5 md:p-10">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div><Eyebrow label="جست‌وجو" n={1} /><h1 className="mt-2 text-[1.65rem] font-semibold md:text-[2.25rem]">{cfg.title}</h1></div>
            <Link to={cfg.path} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 text-[13px] font-medium hover:bg-surface-alt"><ChevronRight size={15} />صفحه {cfg.title}</Link>
          </div>
          <div className="rounded-[36px] bg-page p-2"><SearchBar key={qKey} section={section} cities={cities} types={types} initial={sp} onSubmit={(p) => setSp(p)} /></div>
          {chips.length > 0 && <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="فیلترهای فعال">
            <SlidersHorizontal size={15} className="text-muted" />
            {chips.map((c) => <button key={c.label} onClick={() => update(c.clear)} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary-soft px-3.5 text-[12px] font-medium hover:bg-primary">{c.label}<X size={13} aria-label="حذف فیلتر" /></button>)}
            <button onClick={() => setSp(new URLSearchParams())} className="px-2 text-[12px] text-muted underline underline-offset-4 hover:text-ink">پاک کردن همه</button>
          </div>}
        </section>

        <section className="mt-4 rounded-xl2 bg-surface p-5 md:mt-5 md:p-10">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold">ملک‌های پیدا شده</h2><p className="mt-1 text-xs text-muted" aria-live="polite">{loading ? "در حال دریافت نتایج..." : `${faNum(sorted.length)} نتیجه`}</p></div>
            <div role="radiogroup" aria-label="مرتب‌سازی" className="inline-flex rounded-full bg-surface-alt p-1">
              {SORTS.map(([k, l]) => <button key={k} role="radio" aria-checked={sort === k} onClick={() => update((p) => { p.set("sort", k); p.delete("page"); })}
                className={`min-h-9 rounded-full px-4 text-[12px] font-medium transition ${sort === k ? "bg-ink text-white" : "text-ink-soft hover:bg-white"}`}>{l}</button>)}
            </div>
          </div>
          {error && <div role="alert" className="mb-5 rounded-lg2 border border-danger/30 bg-white p-5 text-sm text-danger">دریافت نتایج با خطا روبه‌رو شد. اتصال سرویس را بررسی و دوباره تلاش کن.</div>}
          {loading ? <CardSkeleton n={8} /> : visible.length
            ? <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">{visible.map((p) => <PropertyCard key={p.id} property={p} />)}</div>
            : !error && <Empty title="ملکی با این مشخصات پیدا نشد" text="فیلترها را کم کن یا محدودهٔ جست‌وجو را گسترده‌تر کن." action={<button onClick={() => setSp(new URLSearchParams())} className="mt-6 min-h-11 rounded-full bg-primary px-6 text-[13px] font-semibold hover:bg-primary-hover">پاک کردن فیلترها</button>} />}
          {!loading && pageCount > 1 && <nav aria-label="صفحه‌بندی" className="mt-12 flex items-center justify-center gap-3">
            <button disabled={cur <= 1} onClick={() => update((p) => p.set("page", String(cur - 1)))} className="grid size-11 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-35" aria-label="صفحه قبل"><ChevronRight size={17} /></button>
            <span className="text-[13px]">صفحه {faNum(cur)} از {faNum(pageCount)}</span>
            <button disabled={cur >= pageCount} onClick={() => update((p) => p.set("page", String(cur + 1)))} className="grid size-11 place-items-center rounded-full bg-primary hover:bg-primary-hover disabled:opacity-35" aria-label="صفحه بعد"><ChevronLeft size={17} /></button>
          </nav>}
        </section>
      </main>
    </Page>
  );
}

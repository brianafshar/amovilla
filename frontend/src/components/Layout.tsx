import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpLeft, House, LayoutDashboard, Menu, Search, X } from "lucide-react";
import { openSearch, useDocked } from "../lib/searchDock";
import { api, type CurrentUser } from "../lib/api";
import { SECTIONS } from "../lib/types";

export function Logo({ light = false }: { light?: boolean }) {
  return <Link to="/" className="flex items-center gap-2.5" aria-label="عموویلا، صفحه اصلی">
    <span className="grid size-10 place-items-center rounded-[14px] bg-ink text-primary"><House size={20} /></span>
    <span className={`text-[1.3rem] font-black ${light ? "text-white" : ""}`}>عموویلا</span>
  </Link>;
}

/** Floating pill navbar (Terra). Transparent-on-hero is handled by the white capsule itself, so it reads on any photo. */
export function Navbar({ overHero = false }: { overHero?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const [isStaff, setIsStaff] = useState(false);
  const docked = useDocked();
  useEffect(() => setOpen(false), [pathname]);
  // Staff get a shortcut to the admin panel; visitors just get a silent 403 here.
  useEffect(() => { api<CurrentUser>("/auth/me/").then((u) => setIsStaff(!!u.is_staff)).catch(() => undefined); }, []);
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 12);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  const link = ({ isActive }: { isActive: boolean }) => `rounded-full px-4 py-2 text-[13px] font-medium transition ${isActive ? "bg-surface-alt text-ink" : "text-ink-soft hover:bg-surface-alt"}`;
  return (
    <header className={`sticky top-0 z-40 ${overHero ? "-mb-[68px] md:-mb-[76px]" : ""}`}>
     <div className="mx-auto max-w-[1280px] px-3 pt-3 md:px-6 md:pt-4">
      <div className={`flex h-14 items-center justify-between rounded-full bg-surface px-3 pe-3 ps-5 transition-shadow md:h-[60px] ${scrolled ? "shadow-float" : ""}`}>
        <Logo />
        {/* centre slot: nav links <-> compact search pill (crossfade when the hero search bar scrolls away) */}
        <div className="grid min-w-0 flex-1 place-items-center px-2">
          <nav className={`hidden items-center gap-1 [grid-area:1/1] lg:flex transition-all duration-300 ${docked ? "pointer-events-none -translate-y-2 opacity-0" : ""}`} aria-label="ناوبری اصلی" aria-hidden={docked}>
            <NavLink to="/" end className={link}>خانه</NavLink>
            {SECTIONS.map((s) => <NavLink key={s.key} to={s.path} className={link}>{s.title}</NavLink>)}
            <a href="/#destinations" className="rounded-full px-4 py-2 text-[13px] font-medium text-ink-soft transition hover:bg-surface-alt">مقصدها</a>
          </nav>
          {docked && <button type="button" onClick={openSearch} aria-label="باز کردن جست‌وجو" className="flex h-11 max-w-full animate-pillIn items-center gap-1 rounded-full border border-line bg-white py-1 pe-1 ps-2 shadow-float transition hover:shadow-md [grid-area:1/1]">
            <span className="px-3 text-[13px] font-medium sm:px-4">مقصد</span>
            <span className="hidden h-5 w-px bg-line sm:block" /><span className="hidden px-4 text-[13px] text-ink-soft sm:block">تاریخ</span>
            <span className="hidden h-5 w-px bg-line md:block" /><span className="hidden px-4 text-[13px] text-ink-soft md:block">تعداد نفرات</span>
            <span className="grid size-9 place-items-center rounded-full bg-primary"><Search size={16} /></span>
          </button>}
        </div>
        <div className="hidden items-center gap-2 lg:flex">
          {isStaff && <Link to="/admin" className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[13px] font-medium text-white hover:bg-ink-soft"><LayoutDashboard size={15} />پنل مدیریت</Link>}
          <Link to="/account" className="rounded-full px-4 py-2.5 text-[13px] font-medium hover:bg-surface-alt">ورود / ثبت‌نام</Link>
          <Link to="/short-stay/search/" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-[13px] font-semibold transition hover:bg-primary-hover">رزرو اقامتگاه <ArrowUpLeft size={15} /></Link>
        </div>
        <button className="grid size-11 place-items-center rounded-full hover:bg-surface-alt lg:hidden" aria-label={open ? "بستن منو" : "باز کردن منو"} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
      {open && <nav className="mt-2 flex flex-col rounded-[24px] bg-surface p-2 shadow-float lg:hidden" aria-label="منوی موبایل">
        {SECTIONS.map((s) => <Link key={s.key} to={s.path} className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-medium hover:bg-surface-alt"><s.icon size={18} />{s.title}</Link>)}
        {isStaff && <Link to="/admin" className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-medium hover:bg-surface-alt"><LayoutDashboard size={18} />پنل مدیریت</Link>}
        <Link to="/account" className="rounded-2xl px-4 py-3.5 text-sm font-medium hover:bg-surface-alt">ورود / ثبت‌نام</Link>
      </nav>}
     </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mx-auto mt-6 max-w-[1280px] px-3 pb-6 md:px-6">
      <div className="rounded-xl2 bg-surface p-8 md:p-12">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div><Logo /><p className="mt-4 max-w-xs text-sm leading-7 text-muted">اقامتگاه و ملک مناسب را با اطلاعات شفاف پیدا کن؛ با پشتیبانی چت و تماس در همه مراحل.</p></div>
          <FooterCol title="بخش‌ها" links={SECTIONS.map((s) => [s.title, s.path])} />
          <FooterCol title="عموویلا" links={[["درباره ما", "/#about"], ["مقصدها", "/#destinations"], ["حساب کاربری", "/account"]]} />
          <FooterCol title="راهنما" links={[["راهنمای رزرو", "#"], ["قوانین و مقررات", "#"], ["حریم خصوصی", "#"], ["سوالات متداول", "#"]]} />
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-xs text-muted">
          <span>© {new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date())} عموویلا · تمامی حقوق محفوظ است.</span>
          <span>تصاویر نمونه: CC0 · Openverse</span>
        </div>
      </div>
    </footer>
  );
}
function FooterCol({ title, links }: { title: string; links: string[][] }) {
  return <div><h3 className="text-sm font-semibold">{title}</h3><ul className="mt-4 space-y-3 text-[13px] text-muted">
    {links.map(([label, to]) => <li key={label}>{to.startsWith("#") || to.startsWith("/#") ? <a href={to} className="hover:text-ink">{label}</a> : <Link to={to} className="hover:text-ink">{label}</Link>}</li>)}
  </ul></div>;
}

/** Page shell: gray page background, white section cards inside. */
export function Page({ children, overHero = false }: { children: ReactNode; overHero?: boolean }) {
  return <div dir="rtl" className="min-h-screen bg-page text-ink"><Navbar overHero={overHero} />{children}<Footer /></div>;
}

/** Terra section label: «درباره [۰۱]» */
export function Eyebrow({ label, n }: { label: string; n: number }) {
  return <p className="text-[11px] text-muted">{label}<sup className="ms-0.5">[{new Intl.NumberFormat("fa-IR").format(n).padStart(2, "۰")}]</sup></p>;
}

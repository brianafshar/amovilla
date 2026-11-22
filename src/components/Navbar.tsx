"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Home as HomeIcon, Menu, Search, X, ChevronDown, Globe } from "lucide-react";
import { useApp } from "./Providers";
import SearchBar from "./SearchBar";
import { formatDate, diffNights } from "@/lib/dates";
import { href } from "@/lib/util";

export interface CityName { slug: string; name_fa: string; name_en: string }

export default function Navbar({ cities }: { cities: CityName[] }) {
  const { locale, t, user, userLoaded, openLogin, logout } = useApp();
  const pathname = usePathname();
  const sp = useSearchParams();
  const isHome = pathname === `/${locale}`;
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 420);
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  useEffect(() => { setMobileNav(false); setMenu(false); setSearchOpen(false); }, [pathname, sp]);
  useEffect(() => {
    const f = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("mousedown", f); return () => document.removeEventListener("mousedown", f);
  }, []);

  const compact = !isHome || scrolled;
  const switchTo = locale === "fa" ? "en" : "fa";
  const switchHref = pathname.replace(/^\/(fa|en)/, `/${switchTo}`) + (sp.toString() ? `?${sp}` : "");

  const cityParam = sp.get("city");
  const cityRow = cities.find((c) => c.slug === cityParam);
  const dest = cityRow ? (locale === "fa" ? cityRow.name_fa : cityRow.name_en) : sp.get("q") || t.search.anywhere;
  const ci = sp.get("checkIn"), co = sp.get("checkOut");
  const dates = ci && co ? `${formatDate(ci, locale, { day: "numeric", month: "short" })} – ${formatDate(co, locale, { day: "numeric", month: "short" })}` : t.search.anyDate;
  const guests = sp.get("guests") ? t.search.guestsValue(Number(sp.get("guests"))) : t.search.guests;
  void diffNights;

  const linkCls = "rounded-full px-4 py-2 text-[14px] text-ink hover:bg-surface-alt";

  return (
    <>
      <header className="fixed inset-x-0 top-3 z-40 px-3 sm:top-4 sm:px-6">
        <div className={`mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 rounded-full bg-surface ps-4 pe-2 shadow-float sm:ps-5 ${scrolled ? "backdrop-blur" : ""}`}>
          <Link href={href(locale)} className="flex shrink-0 items-center gap-2.5" aria-label={t.brand}>
            <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-ink text-white"><HomeIcon size={18} /></span>
            <span className="hidden text-[15px] font-semibold sm:block">{t.brand}</span>
          </Link>

          <div className="flex min-w-0 flex-1 justify-center">
            {compact ? (
              <button onClick={() => setSearchOpen(true)} className="flex min-w-0 max-w-[560px] items-center gap-3 rounded-full border border-line py-1.5 ps-5 pe-1.5 text-[13px] hover:shadow-float" aria-label={t.search.button}>
                <span className="truncate font-medium">{dest}</span>
                <span className="hidden h-5 w-px bg-line sm:block" />
                <span className="hidden truncate text-ink-soft sm:block">{dates}</span>
                <span className="hidden h-5 w-px bg-line md:block" />
                <span className="hidden truncate text-ink-soft md:block">{guests}</span>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary"><Search size={15} /></span>
              </button>
            ) : (
              <nav className="hidden items-center gap-1 lg:flex" aria-label="main">
                <Link className={linkCls} href={href(locale)}>{t.nav.home}</Link>
                <Link className={linkCls} href={href(locale, "/search")}>{t.nav.stays}</Link>
                <Link className={linkCls} href={href(locale, "/soon/business")}>{t.nav.business}</Link>
                <Link className={linkCls} href={href(locale, "/soon/app")}>{t.nav.getApp}</Link>
              </nav>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link href={switchHref} hrefLang={switchTo} className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-[13px] hover:bg-surface-alt sm:flex" aria-label={`Switch language to ${switchTo}`}>
              <Globe size={15} />{t.nav.language}
            </Link>
            <Link href={href(locale, "/host")} className="hidden rounded-full px-3 py-2 text-[13px] hover:bg-surface-alt md:block">{t.nav.becomeHost}</Link>
            {userLoaded && !user && (
              <button onClick={() => openLogin()} className="btn-primary !px-5 !py-2.5">{t.nav.login}</button>
            )}
            {user && (
              <div className="relative" ref={menuRef}>
                <button onClick={() => setMenu(!menu)} aria-haspopup="menu" aria-expanded={menu} className="flex items-center gap-1.5 rounded-full bg-ink py-1.5 ps-1.5 pe-3 text-white">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-[13px] font-semibold text-ink">{(user.name ?? user.mobile).slice(0, 1)}</span>
                  <ChevronDown size={14} />
                </button>
                {menu && (
                  <div role="menu" className="pop absolute end-0 top-full mt-3 w-60 rounded-lg2 border border-line bg-surface p-2 shadow-float">
                    <div className="px-3 pb-2 pt-1.5 text-sm"><div className="font-semibold">{user.name ?? t.nav.account}</div><div className="text-xs text-muted" dir="ltr">{user.mobile}</div></div>
                    <Link role="menuitem" className="block rounded-md2 px-3 py-2.5 text-sm hover:bg-surface-alt" href={href(locale, "/account")}>{t.nav.myBookings}</Link>
                    <Link role="menuitem" className="block rounded-md2 px-3 py-2.5 text-sm hover:bg-surface-alt" href={href(locale, "/account?tab=favorites")}>{t.nav.favorites}</Link>
                    <Link role="menuitem" className="block rounded-md2 px-3 py-2.5 text-sm hover:bg-surface-alt" href={href(locale, "/host")}>{t.nav.hostPanel}</Link>
                    {user.role === "admin" && <Link role="menuitem" className="block rounded-md2 px-3 py-2.5 text-sm hover:bg-surface-alt" href={href(locale, "/admin")}>{t.nav.adminPanel}</Link>}
                    <button role="menuitem" className="block w-full rounded-md2 px-3 py-2.5 text-start text-sm text-danger hover:bg-surface-alt" onClick={() => { setMenu(false); void logout(); }}>{t.nav.logout}</button>
                  </div>
                )}
              </div>
            )}
            <button className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-alt lg:hidden" onClick={() => setMobileNav(!mobileNav)} aria-label="menu" aria-expanded={mobileNav}>{mobileNav ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>

        {mobileNav && (
          <div className="pop mx-auto mt-2 max-w-[1280px] rounded-lg2 bg-surface p-3 shadow-float lg:hidden">
            {[[href(locale), t.nav.home], [href(locale, "/search"), t.nav.stays], [href(locale, "/host"), t.nav.becomeHost], [href(locale, "/soon/business"), t.nav.business], [switchHref, t.nav.language]].map(([h, label]) => (
              <Link key={h + label} href={h} className="block rounded-md2 px-4 py-3 text-[15px] hover:bg-surface-alt">{label}</Link>
            ))}
          </div>
        )}
      </header>

      {searchOpen && (
        <div className="fixed inset-0 z-[90] bg-black/40 p-4 pt-24" onMouseDown={(e) => e.target === e.currentTarget && setSearchOpen(false)}>
          <div className="mx-auto max-w-[1000px]">
            <SearchBar
              onSubmitted={() => setSearchOpen(false)}
              initial={{ city: cityParam ?? undefined, q: sp.get("q") ?? undefined, destLabel: cityRow ? (locale === "fa" ? cityRow.name_fa : cityRow.name_en) : undefined, checkIn: ci ?? undefined, checkOut: co ?? undefined, guests: sp.get("guests") ? Number(sp.get("guests")) : undefined }}
            />
          </div>
        </div>
      )}
    </>
  );
}

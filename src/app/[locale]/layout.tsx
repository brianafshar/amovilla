import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import "@fontsource-variable/vazirmatn";
import "@fontsource-variable/manrope";
import "../globals.css";
import { getDict, isLocale, LOCALES } from "@/i18n";
import Providers from "@/components/Providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getCities } from "@/server/listings";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}
export function generateMetadata({ params }: { params: { locale: string } }): Metadata {
  const t = getDict(isLocale(params.locale) ? params.locale : "fa");
  return { title: { default: `${t.brand} | ${t.hero.title}`, template: `%s | ${t.brand}` }, description: t.home.seoBody.slice(0, 160) };
}

export default function RootLayout({ children, params }: { children: ReactNode; params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale;
  const t = getDict(locale);
  const cities = getCities().map(({ slug, name_fa, name_en }) => ({ slug, name_fa, name_en }));
  return (
    <html lang={locale} dir={t.dir}>
      <body className="min-h-screen">
        <Providers locale={locale}>
          <Suspense fallback={null}><Navbar cities={cities} /></Suspense>
          <main>{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { getDict, isLocale } from "@/i18n";
import { getCategories } from "@/server/listings";
import { href } from "@/lib/util";

/** Placeholder for jabama sections that are out of MVP scope (AI, tours, events, fund, business…). */
export default function Soon({ params }: { params: { locale: string; slug: string } }) {
  if (!isLocale(params.locale)) notFound();
  const locale = params.locale; const t = getDict(locale);
  const cat = getCategories().find((c) => c.slug === params.slug);
  const title = cat ? (locale === "fa" ? cat.title_fa : cat.title_en) : params.slug;
  return (
    <div className="mx-auto max-w-[720px] px-3 pb-6 pt-32 sm:px-6">
      <div className="card-xl p-12 text-center">
        <h1 className="text-3xl font-semibold">{title}</h1>
        <p className="mt-3 text-muted">{locale === "fa" ? "این بخش به‌زودی راه‌اندازی می‌شود." : "This section is coming soon."}</p>
        <Link href={href(locale)} className="btn-primary mt-8">{t.common.goHome}</Link>
      </div>
    </div>
  );
}

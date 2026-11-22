import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, isLocale, pick } from "@/i18n";
import { getCity } from "@/server/listings";
import SearchView from "@/components/SearchView";
export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { locale: string; slug: string } }): Metadata {
  const city = getCity(params.slug);
  if (!city || !isLocale(params.locale)) return {};
  return { title: getDict(params.locale).filters.inCity(pick(city as unknown as Record<string, unknown>, "name", params.locale)) };
}
export default function Page({ params, searchParams }: { params: { locale: string; slug: string }; searchParams: Record<string, string | string[] | undefined> }) {
  if (!isLocale(params.locale) || !getCity(params.slug)) notFound();
  return <SearchView locale={params.locale} searchParams={searchParams} fixedCity={params.slug} />;
}

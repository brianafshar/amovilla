import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import SearchView from "@/components/SearchView";
export const dynamic = "force-dynamic";
export default function Page({ params, searchParams }: { params: { locale: string }; searchParams: Record<string, string | string[] | undefined> }) {
  if (!isLocale(params.locale)) notFound();
  return <SearchView locale={params.locale} searchParams={searchParams} />;
}

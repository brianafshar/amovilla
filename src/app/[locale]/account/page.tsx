import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import AccountView from "@/components/AccountView";
export default function Page({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  return <Suspense fallback={null}><AccountView /></Suspense>;
}

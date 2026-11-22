import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import CheckoutView from "@/components/CheckoutView";
export default function Page({ params }: { params: { locale: string; code: string } }) {
  if (!isLocale(params.locale)) notFound();
  return <CheckoutView code={params.code} />;
}

import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import AdminView from "@/components/AdminView";
export default function Page({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  return <AdminView />;
}

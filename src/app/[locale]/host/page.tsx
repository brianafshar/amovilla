import { notFound } from "next/navigation";
import { isLocale } from "@/i18n";
import HostView from "@/components/HostView";
export default function Page({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  return <HostView />;
}

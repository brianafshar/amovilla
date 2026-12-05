import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Page } from "../components/Layout";

export default function NotFoundPage() {
  return <Page><main className="mx-auto max-w-[1280px] px-3 pt-5 md:px-6"><section className="rounded-xl2 bg-surface px-6 py-24 text-center">
    <p className="text-[11px] text-muted">۴۰۴</p><h1 className="mt-3 text-3xl font-semibold">این صفحه هنوز آماده نیست</h1>
    <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted">آدرس را بررسی کن یا از صفحهٔ اصلی ادامه بده.</p>
    <Link to="/" className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold hover:bg-primary-hover">صفحه اصلی <ArrowLeft size={16} /></Link>
  </section></main></Page>;
}

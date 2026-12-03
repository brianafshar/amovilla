import { Link, Route, Routes } from "react-router-dom";
import { House, CalendarDays, CreditCard, ShieldCheck, Search, UserRound } from "lucide-react";
import AccountPage from "./pages/AccountPage";

function Home() {
  return <main className="min-h-screen bg-[#f7f7f4] text-[#20251f]" dir="rtl">
    <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
      <Link to="/" className="text-2xl font-black tracking-tight">عموویلا</Link>
      <nav className="flex items-center gap-4 text-sm text-stone-600 md:gap-6"><a href="#stays">اقامتگاه‌ها</a><a href="#how">راهنمای رزرو</a><a href="#about">درباره ما</a><Link to="/account" className="inline-flex items-center gap-2 rounded-full bg-[#c8f26b] px-5 py-2.5 font-bold text-[#111]"><UserRound size={16}/> ورود / ثبت‌نام</Link></nav>
    </header>
    <section className="mx-auto grid max-w-6xl gap-10 px-6 pb-24 pt-16 md:grid-cols-[1.1fr_.9fr] md:items-center">
      <div><p className="mb-4 text-sm font-bold text-emerald-800">سفر، با خیال آسوده</p><h1 className="max-w-2xl text-4xl font-black leading-[1.5] md:text-6xl">جایی برای خاطره‌های خوب پیدا کن</h1><p className="mt-6 max-w-xl leading-8 text-stone-600">اقامتگاه مناسب سفرت را پیدا کن، تاریخ را انتخاب کن و با فرایند رزرو شفاف پیش برو.</p><div className="mt-9 flex flex-wrap gap-3"><Link to="/stays" className="rounded-full bg-[#111] px-7 py-3 font-semibold text-white">جست‌وجوی اقامتگاه</Link><Link to="/account" className="rounded-full border border-stone-300 px-7 py-3 font-semibold">حساب کاربری</Link></div></div>
      <div className="rounded-[2rem] bg-[#e6e9df] p-8"><div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white p-5"><House className="mb-4 text-emerald-900"/><strong>اقامتگاه‌های متنوع</strong><p className="mt-2 text-sm text-stone-500">برای هر سبک سفر</p></div>
        <div className="rounded-2xl bg-white p-5"><CalendarDays className="mb-4 text-emerald-900"/><strong>تقویم رزرو</strong><p className="mt-2 text-sm text-stone-500">انتخاب تاریخ اقامت</p></div>
        <div className="rounded-2xl bg-white p-5"><CreditCard className="mb-4 text-emerald-900"/><strong>پرداخت امن</strong><p className="mt-2 text-sm text-stone-500">درگاه قابل اتصال</p></div>
        <div className="rounded-2xl bg-white p-5"><ShieldCheck className="mb-4 text-emerald-900"/><strong>مدیریت مطمئن</strong><p className="mt-2 text-sm text-stone-500">کنترل پنل اختصاصی</p></div>
      </div></div>
    </section>
    <section id="stays" className="mx-auto max-w-6xl px-6 pb-20"><div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-5 text-stone-500"><Search size={20}/><span>بخش جست‌وجو و فهرست اقامتگاه‌ها در گام بعدی توسعه می‌شود.</span></div></section>
    <footer id="about" className="border-t border-stone-200 py-8 text-center text-sm text-stone-500">عموویلا · نسخه پایه در حال توسعه</footer>
  </main>;
}
export default function App() { return <Routes><Route path="/" element={<Home/>}/><Route path="/account" element={<AccountPage/>}/><Route path="*" element={<Home/>}/></Routes>; }

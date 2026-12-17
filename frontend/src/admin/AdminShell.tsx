import { FormEvent, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Bell, CalendarCheck, ClipboardList, History, House, LayoutDashboard, LayoutTemplate, ListChecks, LogOut, MapPin, Menu, ShieldAlert, X } from "lucide-react";
import { api, ApiError, CurrentUser, initializeCsrf } from "../lib/api";
import { Logo } from "../components/Layout";
import { Btn, inputCls, ToastProvider } from "./ui";

const NAV = [
  { to: "/admin", label: "داشبورد", icon: LayoutDashboard, end: true },
  { to: "/admin/properties", label: "ملک‌ها و رسانه", icon: House },
  { to: "/admin/viewing-requests", label: "درخواست‌های بازدید", icon: Bell },
  { to: "/admin/bookings", label: "رزروها", icon: CalendarCheck },
  { to: "/admin/locations", label: "استان، شهر و منطقه", icon: MapPin },
  { to: "/admin/catalog", label: "انواع، امکانات و ویژگی‌ها", icon: ListChecks },
  { to: "/admin/home", label: "اسلایدر و سکشن‌ها", icon: LayoutTemplate },
  { to: "/admin/audit", label: "گزارش تغییرات", icon: History },
];

type State = { status: "loading" } | { status: "anon" } | { status: "forbidden"; user: CurrentUser } | { status: "ok"; user: CurrentUser };

export default function AdminShell() {
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => {
    initializeCsrf().then(() => api<CurrentUser>("/auth/me/"))
      .then((u) => setState(u.is_staff ? { status: "ok", user: u } : { status: "forbidden", user: u }))
      .catch(() => setState({ status: "anon" }));
  }, []);

  if (state.status === "loading") return <div dir="rtl" className="grid min-h-screen place-items-center bg-page text-sm text-muted">در حال بررسی دسترسی...</div>;
  if (state.status === "anon") return <AdminLogin onDone={(u) => setState(u.is_staff ? { status: "ok", user: u } : { status: "forbidden", user: u })} />;
  if (state.status === "forbidden") return <Gate icon={<ShieldAlert size={26} />} title="دسترسی ندارید" text="این حساب کاربری دسترسی مدیریت ندارد. اگر باید ادمین باشید، از مدیر سیستم بخواهید حساب شما را فعال کند.">
    <Btn variant="dark" onClick={async () => { await api("/auth/logout/", { method: "POST" }); setState({ status: "anon" }); }}>خروج از حساب</Btn></Gate>;
  return <Layout user={state.user} onLogout={async () => { await api("/auth/logout/", { method: "POST" }); setState({ status: "anon" }); }} />;
}

function Gate({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }) {
  return <div dir="rtl" className="grid min-h-screen place-items-center bg-page p-4"><div className="w-full max-w-md rounded-xl2 bg-white p-8 text-center">
    <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-primary-soft">{icon}</div>
    <h1 className="text-xl font-semibold">{title}</h1><p className="mt-3 text-sm leading-7 text-muted">{text}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-2">{children}<Link to="/" className="inline-flex min-h-11 items-center rounded-full border border-line px-6 text-[13px] font-semibold hover:bg-surface-alt">بازگشت به سایت</Link></div></div></div>;
}

/** Same mobile + SMS-code login as the public site, shown inline so admins never leave /admin. */
function AdminLogin({ onDone }: { onDone: (u: CurrentUser) => void }) {
  const [step, setStep] = useState<"mobile" | "code">("mobile");
  const [mobile, setMobile] = useState(""); const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      await initializeCsrf();
      if (step === "mobile") {
        await api("/auth/login/otp/", { method: "POST", body: JSON.stringify({ mobile }) });
        setStep("code"); setNotice("اگر این شماره حساب فعالی داشته باشد، کد ورود پیامک می‌شود.");
      } else onDone(await api<CurrentUser>("/auth/login/otp/verify/", { method: "POST", body: JSON.stringify({ mobile, code }) }));
    } catch (err) { setError(err instanceof ApiError ? err.message : "ارتباط با سرور برقرار نشد."); }
    finally { setBusy(false); }
  }
  return <div dir="rtl" className="grid min-h-screen place-items-center bg-page p-4"><div className="w-full max-w-md rounded-xl2 bg-white p-8">
    <Logo /><h1 className="mt-6 text-xl font-semibold">ورود به پنل مدیریت</h1>
    <p className="mt-2 text-sm leading-7 text-muted">با همان شماره موبایلی که در سایت دارید وارد شوید؛ کد تأیید پیامک می‌شود.</p>
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-[12px] font-medium">شماره موبایل
        <input className={`${inputCls} mt-1.5 text-left`} dir="ltr" inputMode="tel" autoComplete="tel" placeholder="09xxxxxxxxx" value={mobile} onChange={(e) => setMobile(e.target.value)} disabled={step === "code"} required /></label>
      {step === "code" && <label className="block text-[12px] font-medium">کد تأیید ۶ رقمی
        <input className={`${inputCls} mt-1.5 text-center tracking-[.5em]`} dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required autoFocus /></label>}
      {notice && !error && <p className="rounded-2xl bg-primary-soft px-4 py-3 text-[12px] leading-6">{notice}</p>}
      {error && <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-[12px] leading-6 text-danger">{error}</p>}
      <Btn variant="primary" loading={busy} className="w-full" onClick={() => undefined} type="submit">{step === "mobile" ? "دریافت کد" : "ورود"}</Btn>
      {step === "code" && <button type="button" className="w-full text-[12px] text-muted underline" onClick={() => { setStep("mobile"); setCode(""); setNotice(""); }}>تغییر شماره</button>}
    </form></div></div>;
}

function Layout({ user, onLogout }: { user: CurrentUser; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  const side = (
    <nav aria-label="منوی مدیریت" className="flex flex-col gap-1">
      {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex min-h-11 items-center gap-3 rounded-2xl px-4 text-[13px] font-medium transition ${isActive ? "bg-primary text-ink" : "text-ink-soft hover:bg-surface-alt"}`}><n.icon size={17} />{n.label}</NavLink>)}
    </nav>);
  return (
    <ToastProvider>
      <div dir="rtl" className="min-h-screen bg-page text-ink md:flex">
        <aside className="hidden w-[270px] shrink-0 p-3 md:block"><div className="sticky top-3 flex max-h-[calc(100vh-24px)] flex-col rounded-xl2 bg-white p-4">
          <div className="mb-5 flex items-center justify-between px-2"><Logo /><span className="rounded-full bg-ink px-2.5 py-1 text-[10px] text-primary">ادمین</span></div>
          <div className="overflow-auto">{side}</div>
          <div className="mt-4 border-t border-line pt-4 text-[12px]"><p className="px-2 text-muted" dir="ltr">{user.mobile}</p>
            <div className="mt-2 flex gap-1"><Link to="/" className="flex min-h-10 flex-1 items-center justify-center rounded-full border border-line text-[12px] hover:bg-surface-alt">مشاهده سایت</Link>
              <button onClick={onLogout} aria-label="خروج" className="grid size-10 place-items-center rounded-full border border-line hover:bg-surface-alt"><LogOut size={15} /></button></div></div>
        </div></aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex items-center justify-between bg-page/90 px-4 py-3 backdrop-blur md:hidden">
            <Logo /><button onClick={() => setOpen(true)} aria-label="باز کردن منو" className="grid size-11 place-items-center rounded-full bg-white"><Menu size={20} /></button></header>
          {open && <div className="fixed inset-0 z-40 md:hidden"><div className="absolute inset-0 bg-black/45" onClick={() => setOpen(false)} />
            <div className="absolute inset-y-0 start-0 w-[84%] max-w-[320px] overflow-auto bg-white p-4">
              <div className="mb-4 flex items-center justify-between"><Logo /><button onClick={() => setOpen(false)} aria-label="بستن منو" className="grid size-10 place-items-center rounded-full hover:bg-surface-alt"><X size={18} /></button></div>
              {side}<div className="mt-4 border-t border-line pt-4"><Link to="/" className="flex min-h-11 items-center gap-2 px-3 text-[13px]"><ClipboardList size={16} />مشاهده سایت</Link>
                <button onClick={onLogout} className="flex min-h-11 w-full items-center gap-2 px-3 text-[13px] text-danger"><LogOut size={16} />خروج</button></div></div></div>}
          <main className="mx-auto max-w-[1180px] p-3 pb-24 md:p-6 md:pb-10"><Outlet /></main>
        </div></div>
    </ToastProvider>
  );
}

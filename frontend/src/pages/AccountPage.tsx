import { FormEvent, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, KeyRound, LoaderCircle, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { api, ApiError, CurrentUser, initializeCsrf } from "../lib/api";

type Mode = "login" | "register" | "verify" | "otp-login" | "otp-login-verify";
const fieldClass = "w-full rounded-2xl border border-[#e6e6e6] bg-white px-4 py-3.5 text-sm outline-none transition focus:border-[#111] focus:ring-2 focus:ring-[#eaf9c4]";
const primaryClass = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#c8f26b] px-6 py-3 text-sm font-bold text-[#111] transition hover:bg-[#b9e656] disabled:cursor-not-allowed disabled:opacity-60";

export default function AccountPage() {
  const [params] = useSearchParams();
  const hostNotice = params.get("host") && <p role="status" className="mb-6 rounded-2xl bg-[#eaf9c4] p-4 text-sm font-semibold leading-7">نقش میزبان به‌زودی به سایت اضافه می‌شود. فعلاً برای میزبانی، اطلاعات خود را برای ادمین ارسال کنید.</p>;
  const [mode, setMode] = useState<Mode>("login");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    initializeCsrf().then(() => api<CurrentUser>("/auth/me/")).then(setUser).catch(() => undefined);
  }, []);

  function switchMode(next: Mode) {
    setMode(next); setError(""); setNotice("");
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await initializeCsrf();
      if (mode === "login") {
        const result = await api<CurrentUser>("/auth/login/", { method: "POST", body: JSON.stringify({ mobile, password }) });
        setUser(result);
      } else if (mode === "otp-login") {
        await api("/auth/login/otp/", { method: "POST", body: JSON.stringify({ mobile }) });
        setMode("otp-login-verify");
        setNotice("اگر حساب فعالی با این شماره وجود داشته باشد، کد ورود ارسال می‌شود.");
      } else if (mode === "otp-login-verify") {
        const result = await api<CurrentUser>("/auth/login/otp/verify/", { method: "POST", body: JSON.stringify({ mobile, code }) });
        setUser(result);
      } else if (mode === "register") {
        await api("/auth/register/otp/", { method: "POST", body: JSON.stringify({ mobile }) });
        setMode("verify");
        setNotice("اگر سرویس پیامک پیکربندی شده باشد، کد تأیید ارسال می‌شود. در محیط توسعه کد در ترمینال بک‌اند نمایش داده می‌شود.");
      } else {
        const result = await api<CurrentUser>("/auth/register/verify/", {
          method: "POST", body: JSON.stringify({ mobile, code, password, first_name: firstName, last_name: lastName }),
        });
        setUser(result);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ارتباط با سرور برقرار نشد.");
    } finally { setBusy(false); }
  }

  async function signOut() {
    setBusy(true); setError("");
    try { await initializeCsrf(); await api("/auth/logout/", { method: "POST" }); setUser(null); setPassword(""); setNotice("با موفقیت خارج شدید."); }
    catch (err) { setError(err instanceof ApiError ? err.message : "خروج انجام نشد."); }
    finally { setBusy(false); }
  }

  if (user) return <main className="min-h-screen bg-[#efefef] px-4 py-12" dir="rtl">
    <section className="mx-auto max-w-2xl rounded-[2rem] bg-white p-7 md:p-10">
      {hostNotice}
      <div className="mb-8 flex items-center gap-3"><span className="grid size-12 place-items-center rounded-2xl bg-[#eaf9c4]"><UserRound/></span><div><p className="text-xs text-[#7a7a7a]">حساب کاربری</p><h1 className="text-2xl font-black">خوش آمدی {user.first_name || "به عموویلا"}</h1></div></div>
      <div className="space-y-4 rounded-2xl bg-[#f6f6f6] p-5 text-sm">
        <p><span className="text-[#7a7a7a]">شماره موبایل: </span><b dir="ltr">{user.mobile}</b></p>
        <p><span className="text-[#7a7a7a]">نام: </span><b>{user.first_name || "ثبت نشده"} {user.last_name}</b></p>
        <p><span className="text-[#7a7a7a]">ایمیل: </span><b>{user.email || "ثبت نشده"}</b></p>
        <p className="flex items-center gap-2 text-emerald-800"><ShieldCheck size={17}/> شماره موبایل تأیید شده است</p>
      </div>
      {user.is_staff && <Link to="/admin" className="mt-6 me-3 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#111] px-6 text-sm font-semibold text-white">ورود به پنل مدیریت <ArrowLeft size={16}/></Link>}
      <button onClick={signOut} disabled={busy} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border border-[#e6e6e6] px-6 text-sm font-semibold"><LogOut size={17}/> خروج از حساب</button>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      {notice && <p className="mt-4 text-sm text-emerald-800">{notice}</p>}
    </section>
  </main>;

  return <main className="min-h-screen bg-[#efefef] px-4 py-10 md:py-16" dir="rtl">
    <div className="mx-auto max-w-5xl overflow-hidden rounded-[2rem] bg-white md:grid md:grid-cols-[.9fr_1.1fr]">
      <aside className="relative hidden min-h-[650px] flex-col justify-between overflow-hidden bg-[#c8f26b] p-10 md:flex">
        <Link to="/" className="text-2xl font-black">عموویلا</Link>
        <div><span className="mb-5 inline-flex rounded-full bg-white/70 px-4 py-2 text-xs font-semibold">سفر بعدی از اینجا شروع می‌شود</span><h1 className="text-4xl font-black leading-[1.6]">اقامت خوب،<br/>خاطره خوب‌تر.</h1><p className="mt-4 max-w-xs text-sm leading-7 text-[#3a3a3a]">وارد حساب شو و رزروها و درخواست‌هایت را یک‌جا پیگیری کن.</p></div>
        <p className="text-xs text-[#3a3a3a]">Amovilla · Stay a little closer to what matters</p>
      </aside>
      <section className="p-6 md:p-12">
        <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm text-[#7a7a7a]"><ArrowLeft size={16}/> بازگشت به صفحه اصلی</Link>
        {hostNotice}
        <div className="mb-8"><span className="mb-4 grid size-12 place-items-center rounded-2xl bg-[#f6f6f6]"><KeyRound/></span><h2 className="text-2xl font-black">{mode === "verify" ? "تأیید شماره موبایل" : mode === "otp-login-verify" ? "تأیید کد ورود" : mode === "otp-login" ? "ورود با کد یکبارمصرف" : mode === "register" ? "ساخت حساب کاربری" : "ورود به عموویلا"}</h2><p className="mt-2 text-sm leading-7 text-[#7a7a7a]">{mode === "verify" ? "کد شش‌رقمی ارسال‌شده را وارد کن و ثبت‌نام را کامل کن." : mode === "otp-login-verify" ? "کد شش‌رقمی ارسال‌شده را وارد کن تا وارد حساب شوی." : "برای ادامه، اطلاعات حساب خود را وارد کن."}</p></div>
        {!["verify", "otp-login", "otp-login-verify"].includes(mode) && <div className="mb-6 grid grid-cols-2 rounded-full bg-[#f6f6f6] p-1">
          <button onClick={() => switchMode("login")} className={`rounded-full py-3 text-sm font-semibold ${mode === "login" ? "bg-white shadow-sm" : "text-[#7a7a7a]"}`}>ورود</button>
          <button onClick={() => switchMode("register")} className={`rounded-full py-3 text-sm font-semibold ${mode === "register" ? "bg-white shadow-sm" : "text-[#7a7a7a]"}`}>ثبت‌نام</button>
        </div>}
        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && <div className="grid grid-cols-2 gap-3"><input className={fieldClass} placeholder="نام" value={firstName} onChange={e=>setFirstName(e.target.value)}/><input className={fieldClass} placeholder="نام خانوادگی" value={lastName} onChange={e=>setLastName(e.target.value)}/></div>}
          <label className="block text-xs font-semibold text-[#3a3a3a]">شماره موبایل<input className={`${fieldClass} mt-2`} dir="ltr" inputMode="tel" autoComplete="tel" placeholder="09123456789" value={mobile} onChange={e=>setMobile(e.target.value)} required disabled={mode === "verify" || mode === "otp-login-verify"}/></label>
          {mode === "verify" || mode === "otp-login-verify" ? <label className="block text-xs font-semibold text-[#3a3a3a]">کد تأیید<input className={`${fieldClass} mt-2 text-center tracking-[.5em]`} dir="ltr" inputMode="numeric" maxLength={6} placeholder="------" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} required/></label> : mode !== "otp-login" ? <label className="block text-xs font-semibold text-[#3a3a3a]">رمز عبور<input className={`${fieldClass} mt-2`} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder="حداقل ۸ کاراکتر" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8}/></label> : null}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {notice && <p role="status" className="rounded-xl bg-[#eaf9c4] p-3 text-sm leading-6 text-[#3a3a3a]">{notice}</p>}
          <button type="submit" disabled={busy} className={`${primaryClass} w-full`}>{busy ? <LoaderCircle className="animate-spin" size={18}/> : mode === "verify" ? <CheckCircle2 size={18}/> : <ArrowLeft size={18}/>} {mode === "verify" ? "تأیید و ساخت حساب" : mode === "otp-login-verify" ? "ورود به حساب" : mode === "register" ? "دریافت کد تأیید" : mode === "otp-login" ? "دریافت کد ورود" : "ورود به حساب"}</button>
          {(mode === "verify" || mode === "otp-login-verify") && <button type="button" onClick={()=>switchMode(mode === "verify" ? "register" : "otp-login")} className="w-full py-2 text-sm text-[#7a7a7a]">اصلاح شماره موبایل</button>}
          {mode === "login" && <button type="button" onClick={()=>switchMode("otp-login")} className="w-full py-2 text-sm font-semibold text-[#3a3a3a]">ورود با کد یکبارمصرف</button>}
        </form>
      </section>
    </div>
  </main>;
}

"use client";

import { useState } from "react";
import { useApp } from "./Providers";
import { api } from "@/lib/client";

export function SeoText() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <h2 className="text-xl font-semibold md:text-2xl">{t.home.seoTitle}</h2>
      <p className={`mt-3 max-w-[78ch] text-[14px] leading-8 text-muted ${open ? "" : "line-clamp-3"}`}>{t.home.seoBody}</p>
      <button className="mt-2 text-sm underline underline-offset-4" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? t.home.seoLess : t.home.seoMore}</button>
    </div>
  );
}

export function Newsletter() {
  const { t } = useApp();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await api("/api/newsletter", { method: "POST", json: { email } }); setState("ok"); setEmail(""); } catch { setState("err"); }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <p className="text-[15px] font-medium">{t.home.newsletterText}</p>
      <div className="flex w-full gap-2 md:w-auto">
        <input type="email" required dir="ltr" value={email} onChange={(e) => { setEmail(e.target.value); setState("idle"); }} placeholder={t.home.email} className="input md:w-72" aria-label={t.home.email} />
        <button className="btn-primary shrink-0 !px-6" type="submit">{t.home.submit}</button>
      </div>
      {state === "ok" && <p className="text-sm" role="status">{t.home.subscribed}</p>}
      {state === "err" && <p className="text-sm text-danger" role="alert">{t.common.error}</p>}
    </form>
  );
}

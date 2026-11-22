"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useApp } from "./Providers";
import { api, ApiError } from "@/lib/client";

export default function AuthModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { t } = useApp();
  const [step, setStep] = useState<"mobile" | "code">("mobile");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    setErr(""); setBusy(true);
    try {
      const r = await api<{ mobile: string; devCode?: string }>("/api/auth/request-otp", { method: "POST", json: { mobile } });
      setMobile(r.mobile); setDevCode(r.devCode ?? null); setStep("code");
    } catch (e) {
      setErr(e instanceof ApiError && e.code === "invalid_mobile" ? t.auth.invalidMobile : e instanceof ApiError && e.status === 429 ? e.message : t.common.error);
    } finally { setBusy(false); }
  }
  async function verify() {
    setErr(""); setBusy(true);
    try {
      await api("/api/auth/verify", { method: "POST", json: { mobile, code: code.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))), name: name || undefined } });
      onDone();
    } catch (e) {
      setErr(e instanceof ApiError && e.code === "invalid_code" ? t.auth.invalidCode : t.common.error);
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={t.auth.title}>
      <div className="pop w-full max-w-md rounded-t-xl2 bg-surface p-8 sm:rounded-xl2">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">{step === "mobile" ? t.auth.title : t.auth.codeTitle}</h2>
            <p className="mt-1 text-sm text-muted">{step === "mobile" ? t.auth.subtitle : t.auth.codeSubtitle(mobile)}</p>
          </div>
          <button onClick={onClose} aria-label={t.auth.close} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line hover:bg-surface-alt"><X size={18} /></button>
        </div>

        {step === "mobile" ? (
          <div className="space-y-4">
            <label className="block text-xs text-muted">{t.auth.mobile}
              <input className="input mt-1.5 text-start" dir="ltr" inputMode="tel" autoFocus value={mobile} placeholder={t.auth.mobilePlaceholder} onChange={(e) => setMobile(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
            </label>
            {err && <p className="text-sm text-danger" role="alert">{err}</p>}
            <button className="btn-primary w-full" disabled={busy || mobile.length < 10} onClick={send}>{t.auth.sendCode}</button>
          </div>
        ) : (
          <div className="space-y-4">
            {devCode && <p className="rounded-md2 bg-primary-soft px-4 py-3 text-sm" dir="ltr">{t.auth.devCode(devCode)}</p>}
            <label className="block text-xs text-muted">{t.auth.code}
              <input className="input mt-1.5 text-center tracking-[0.5em]" dir="ltr" inputMode="numeric" maxLength={5} autoFocus value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && code.length === 5 && verify()} />
            </label>
            <label className="block text-xs text-muted">{t.auth.name}
              <input className="input mt-1.5" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            {err && <p className="text-sm text-danger" role="alert">{err}</p>}
            <button className="btn-primary w-full" disabled={busy || code.length !== 5} onClick={verify}>{t.auth.verify}</button>
            <div className="flex justify-between text-sm text-muted">
              <button className="underline" onClick={() => { setStep("mobile"); setCode(""); setErr(""); }}>{t.auth.edit}</button>
              <button className="underline" onClick={send} disabled={busy}>{t.auth.resend}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

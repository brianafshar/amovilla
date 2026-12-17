import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, LoaderCircle, X } from "lucide-react";
import { faN } from "./lib";

export const inputCls = "w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm outline-none transition placeholder:text-muted/70 focus:border-ink focus:ring-2 focus:ring-primary-soft disabled:bg-surface-alt disabled:text-muted";

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "dark" | "ghost" | "danger"; loading?: boolean; small?: boolean };
export function Btn({ variant = "primary", loading, small, className = "", children, disabled, ...rest }: BtnProps) {
  const v = { primary: "bg-primary text-ink hover:bg-primary-hover", dark: "bg-ink text-white hover:bg-ink-soft", ghost: "border border-line bg-white hover:bg-surface-alt", danger: "border border-danger/40 bg-white text-danger hover:bg-danger/5" }[variant];
  return <button type="button" {...rest} disabled={disabled || loading}
    className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-55 ${small ? "min-h-9 px-4 text-[12px]" : "min-h-11 px-6 text-[13px]"} ${v} ${className}`}>
    {loading && <LoaderCircle size={15} className="animate-spin" />}{children}</button>;
}

export function Card({ title, subtitle, actions, children, className = "" }: { title?: string; subtitle?: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`rounded-lg2 bg-white p-5 md:p-7 ${className}`}>
    {(title || actions) && <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div>{title && <h2 className="text-[15px] font-semibold">{title}</h2>}{subtitle && <p className="mt-1 text-xs leading-6 text-muted">{subtitle}</p>}</div>{actions}</div>}
    {children}</section>;
}

export function Field({ label, error, help, children, className = "", group = false }: { label: string; error?: string[]; help?: string; children: ReactNode; className?: string; group?: boolean }) {
  // `group`: the control holds several buttons/inputs (chips, file picker...) so a wrapping <label> would pollute their names.
  const head = "mb-1.5 block text-[12px] font-medium text-ink-soft";
  return <div className={className} {...(group ? { role: "group", "aria-label": label } : {})}>
    {group ? <><span className={head}>{label}</span><div className="mt-1.5 font-normal">{children}</div></>
      : <label className={head}>{label}<div className="mt-1.5 font-normal">{children}</div></label>}
    {help && !error?.length && <p className="mt-1.5 text-[11px] leading-5 text-muted">{help}</p>}
    {error?.length ? <p role="alert" className="mt-1.5 text-[12px] leading-5 text-danger">{error.join(" ")}</p> : null}</div>;
}

export function Badge({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "lime" | "red" | "amber" | "blue" }) {
  const t = { gray: "bg-surface-alt text-ink-soft", lime: "bg-primary-soft text-ink", red: "bg-danger/10 text-danger", amber: "bg-[#fff3d6] text-[#8a5a00]", blue: "bg-[#e6f0ff] text-[#1f4fa3]" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${t}`}>{children}</span>;
}
export const statusTone = (s: string): "gray" | "lime" | "red" | "amber" =>
  ({ active: "lime", confirmed: "lime", done: "lime", scheduled: "lime", draft: "gray", inactive: "gray", new: "amber", pending_payment: "amber", reviewing: "amber", coordinating: "amber", cancelled: "red", expired: "red", archived: "gray", closed: "gray", sold: "gray", rented: "gray" } as Record<string, "gray" | "lime" | "red" | "amber">)[s] || "gray";

export function Modal({ open, title, onClose, children, footer, wide }: { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  // Callers pass an inline onClose; keeping it in a ref stops the effect from re-running (and stealing focus) on every keystroke.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const key = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", key);
    (ref.current?.querySelector<HTMLElement>("[data-body] :is(input:not([type=file]),select,textarea)") ?? ref.current?.querySelector<HTMLElement>("button"))?.focus();
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = ""; prev?.focus(); };
  }, [open]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 md:items-center md:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`flex max-h-[92vh] w-full flex-col rounded-t-[28px] bg-white md:rounded-xl2 ${wide ? "md:max-w-3xl" : "md:max-w-xl"}`}>
      <div className="flex items-center justify-between border-b border-line px-6 py-4"><h2 className="text-[15px] font-semibold">{title}</h2>
        <button onClick={onClose} aria-label="بستن" className="grid size-10 place-items-center rounded-full hover:bg-surface-alt"><X size={18} /></button></div>
      <div data-body className="overflow-auto px-6 py-5">{children}</div>
      {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
    </div></div>;
}

type Toast = { id: number; kind: "ok" | "err"; text: string };
const ToastCtx = createContext<(kind: "ok" | "err", text: string) => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((kind: "ok" | "err", text: string) => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, kind, text }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), kind === "err" ? 7000 : 3500);
  }, []);
  return <ToastCtx.Provider value={push}>{children}
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {items.map((t) => <div key={t.id} role={t.kind === "err" ? "alert" : "status"} className={`pointer-events-auto flex max-w-md items-center gap-2 rounded-full px-5 py-3 text-[13px] shadow-float ${t.kind === "ok" ? "bg-ink text-white" : "bg-danger text-white"}`}>
        {t.kind === "ok" ? <CheckCircle2 size={16} className="text-primary" /> : <AlertTriangle size={16} />}{t.text}</div>)}
    </div></ToastCtx.Provider>;
}

/** Promise-based confirm dialog: `if (await confirm("...")) ...` */
export function useConfirm() {
  const [state, setState] = useState<{ text: string; resolve: (v: boolean) => void; danger: boolean } | null>(null);
  const confirm = useCallback((text: string, danger = true) => new Promise<boolean>((resolve) => setState({ text, resolve, danger })), []);
  const close = (v: boolean) => { state?.resolve(v); setState(null); };
  const dialog = <Modal open={!!state} title="تأیید" onClose={() => close(false)}
    footer={<><Btn variant="ghost" onClick={() => close(false)}>انصراف</Btn><Btn variant={state?.danger ? "danger" : "dark"} onClick={() => close(true)}>تأیید</Btn></>}>
    <p className="text-sm leading-7">{state?.text}</p></Modal>;
  return { confirm, dialog };
}

export function Pager({ count, page, size = 20, onPage }: { count: number; page: number; size?: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(count / size));
  if (pages <= 1) return null;
  return <nav aria-label="صفحه‌بندی" className="mt-5 flex items-center justify-center gap-3 text-[13px]">
    <button disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="صفحه قبل" className="grid size-10 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-35"><ChevronRight size={16} /></button>
    <span>صفحه {faN(page)} از {faN(pages)}</span>
    <button disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="صفحه بعد" className="grid size-10 place-items-center rounded-full border border-line hover:bg-surface-alt disabled:opacity-35"><ChevronLeft size={16} /></button>
  </nav>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg2 border border-dashed border-line px-6 py-12 text-center text-sm text-muted">{children}</div>;
}
export function Loading() { return <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted"><LoaderCircle size={18} className="animate-spin" />در حال دریافت...</div>; }
export function ErrorBox({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-5 py-4 text-sm text-danger"><span>{children}</span>{onRetry && <Btn small variant="ghost" onClick={onRetry}>تلاش دوباره</Btn>}</div>;
}
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[1.5rem] font-semibold md:text-[1.75rem]">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}</div>{actions}</div>;
}
export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: { key: T; label: string }[] }) {
  return <div role="tablist" className="mb-6 inline-flex flex-wrap gap-1 rounded-full bg-white p-1">
    {items.map((i) => <button key={i.key} role="tab" aria-selected={value === i.key} onClick={() => onChange(i.key)}
      className={`min-h-10 rounded-full px-5 text-[13px] font-medium transition ${value === i.key ? "bg-ink text-white" : "text-ink-soft hover:bg-surface-alt"}`}>{i.label}</button>)}</div>;
}
export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="inline-flex min-h-10 items-center gap-3 text-[13px]">
    <span className={`relative h-6 w-11 rounded-full transition ${checked ? "bg-ink" : "bg-line"}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${checked ? "end-0.5" : "end-[22px]"}`} /></span>{label}</button>;
}

type SelectOption = { value: string | number; label: string };
const norm = (s: string) => s.replace(/ي/g, "ی").replace(/ك/g, "ک").replace(/[\u200c\s]+/g, "");

/** Select you can type into; Arabic/Persian letter variants and half-spaces are ignored when matching. */
export function SearchSelect({ value, onChange, options, disabled, placeholder = "تایپ یا انتخاب کنید", label }: { value: string | number; onChange: (v: string) => void; options: SelectOption[]; disabled?: boolean; placeholder?: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const selected = options.find((o) => String(o.value) === String(value))?.label ?? "";
  const shown = options.filter((o) => norm(o.label).includes(norm(q)));
  useEffect(() => { listRef.current?.children[at]?.scrollIntoView({ block: "nearest" }); }, [at, open]);
  const close = () => { setOpen(false); setQ(""); setAt(0); };
  const pick = (o: SelectOption) => { onChange(String(o.value)); close(); };
  return <div className="relative">
    <input role="combobox" aria-label={label} aria-expanded={open} autoComplete="off" className={inputCls} disabled={disabled} placeholder={placeholder}
      value={open ? q : selected} onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={close}
      onChange={(e) => { setQ(e.target.value); setAt(0); setOpen(true); }}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setOpen(true); setAt((i) => Math.max(0, Math.min(shown.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))); }
        else if (e.key === "Enter") { e.preventDefault(); if (open && shown[at]) pick(shown[at]); }
        else if (e.key === "Escape" && open) { e.stopPropagation(); close(); }
      }} />
    {open && !disabled && <ul ref={listRef} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-auto rounded-2xl border border-line bg-white p-1 shadow-float">
      {shown.map((o, i) => <li key={o.value} role="option" aria-selected={String(o.value) === String(value)} onMouseDown={(e) => { e.preventDefault(); pick(o); }} onMouseEnter={() => setAt(i)}
        className={`cursor-pointer rounded-xl px-3 py-2 text-[13px] ${i === at ? "bg-primary-soft" : ""}`}>{o.label}</li>)}
      {!shown.length && <li className="px-3 py-2 text-[12px] text-muted">موردی پیدا نشد.</li>}
    </ul>}
  </div>;
}

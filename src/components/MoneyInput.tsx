"use client";

import { useApp } from "./Providers";

const toLatin = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/**
 * Forgiving numeric input (Postel's law): accepts Persian/Arabic digits, commas, spaces and pasted text,
 * shows grouped digits in the user's own numerals, and hands back a clean digit string.
 */
export default function MoneyInput({ value, onChange, invalid, ...rest }: {
  value: string; onChange: (digits: string) => void; invalid?: boolean;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const { locale } = useApp();
  const shown = value ? Number(value).toLocaleString(locale === "fa" ? "fa-IR" : "en-US") : "";
  return (
    <input
      {...rest}
      inputMode="numeric" dir="ltr" autoComplete="off" value={shown} aria-invalid={invalid || undefined}
      onChange={(e) => onChange(toLatin(e.target.value).replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 11))}
      className={`${rest.className ?? "input"} ${invalid ? "!border-danger" : ""}`}
    />
  );
}

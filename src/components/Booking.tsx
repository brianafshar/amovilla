"use client";

import { useApp } from "./Providers";
import { fmtMoney } from "@/i18n";

const STYLE: Record<string, string> = {
  confirmed: "bg-primary text-ink", completed: "bg-ink text-white", pending_payment: "bg-surface-alt text-ink", pending_host: "bg-surface-alt text-ink",
  cancelled: "bg-danger/10 text-danger", expired: "bg-danger/10 text-danger",
};
export function StatusBadge({ status }: { status: string }) {
  const { t } = useApp();
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${STYLE[status] ?? "bg-surface-alt"}`}>{t.booking.status[status as keyof typeof t.booking.status] ?? status}</span>;
}

export interface Breakdown { nights: number; subtotal: number; extraGuests: number; extraGuestsFee: number; discountPercent: number; discountAmount: number; serviceFee: number; total: number }
export function PriceBreakdown({ b }: { b: Breakdown }) {
  const { t, locale } = useApp();
  const row = "flex items-center justify-between text-[14px]";
  return (
    <div className="space-y-2.5">
      <div className={row}><span className="text-muted">{t.booking.nights(b.nights)}</span><span>{fmtMoney(b.subtotal, locale)}</span></div>
      {b.discountAmount > 0 && <div className={row}><span className="text-muted">{t.booking.discount}</span><span>− {fmtMoney(b.discountAmount, locale)}</span></div>}
      {b.extraGuests > 0 && <div className={row}><span className="text-muted">{t.booking.extraGuests(b.extraGuests)}</span><span>{fmtMoney(b.extraGuestsFee, locale)}</span></div>}
      <div className={row}><span className="text-muted">{t.booking.serviceFee}</span><span>{fmtMoney(b.serviceFee, locale)}</span></div>
      <div className="flex items-center justify-between border-t border-line pt-3 text-[16px] font-semibold"><span>{t.booking.total}</span><span>{fmtMoney(b.total, locale)} {t.units.toman}</span></div>
    </div>
  );
}

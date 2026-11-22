import { eachNight, isWeekendNight, diffNights } from "./dates";

export const SERVICE_FEE_RATE = 0.03;

export interface PricingSource {
  base_price: number;
  weekend_price: number | null;
  extra_person_fee: number;
  capacity_std: number;
  capacity_max: number;
  discount_percent: number;
  min_nights: number;
}

export interface Quote {
  ok: boolean;
  reason?: "min_nights" | "capacity" | "dates";
  minNights?: number;
  nights: number;
  nightly: { date: string; price: number }[];
  subtotal: number; // sum of nightly prices (before discount, excl. extras)
  extraGuests: number;
  extraGuestsFee: number;
  discountPercent: number;
  discountAmount: number;
  serviceFee: number;
  total: number;
  avgPerNight: number;
}

/**
 * Single source of truth for price calculation (used by search, quote and booking APIs).
 * overrides: date -> custom price set by host.
 * The discount applies to nightly rates; extra-guest fee and service fee are computed afterwards.
 */
export function quote(src: PricingSource, checkIn: string, checkOut: string, guests: number, overrides: Record<string, number> = {}): Quote {
  const nights = diffNights(checkIn, checkOut);
  const empty: Quote = {
    ok: false, nights, nightly: [], subtotal: 0, extraGuests: 0, extraGuestsFee: 0,
    discountPercent: src.discount_percent, discountAmount: 0, serviceFee: 0, total: 0, avgPerNight: 0,
  };
  if (nights < 1) return { ...empty, reason: "dates" };
  if (guests < 1 || guests > src.capacity_max) return { ...empty, reason: "capacity" };
  if (nights < src.min_nights) return { ...empty, reason: "min_nights", minNights: src.min_nights };

  const nightly = eachNight(checkIn, checkOut).map((date) => ({
    date,
    price: overrides[date] ?? (isWeekendNight(date) && src.weekend_price ? src.weekend_price : src.base_price),
  }));
  const subtotal = nightly.reduce((s, n) => s + n.price, 0);
  const discountAmount = Math.round((subtotal * src.discount_percent) / 100);
  const extraGuests = Math.max(0, guests - src.capacity_std);
  const extraGuestsFee = extraGuests * src.extra_person_fee * nights;
  const base = subtotal - discountAmount + extraGuestsFee;
  const serviceFee = Math.round((base * SERVICE_FEE_RATE) / 1000) * 1000;
  const total = base + serviceFee;
  return {
    ok: true, nights, nightly, subtotal, extraGuests, extraGuestsFee,
    discountPercent: src.discount_percent, discountAmount, serviceFee, total,
    avgPerNight: Math.round((subtotal - discountAmount) / nights),
  };
}

/** Refund rule shared by API and UI. Returns the refundable fraction (0..1). */
export function refundFraction(policy: string, checkIn: string, now: Date = new Date()): number {
  const ci = new Date(checkIn + "T14:00:00Z").getTime();
  const hours = (ci - now.getTime()) / 3600000;
  if (policy === "strict") return hours >= 14 * 24 ? 1 : 0.3;
  if (policy === "moderate") return hours >= 7 * 24 ? 1 : hours >= 72 ? 0.5 : 0;
  return hours >= 72 ? 1 : 0.75; // flexible
}

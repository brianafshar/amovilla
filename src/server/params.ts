import { z } from "zod";
import type { SearchParams } from "./listings";
import { AMENITY_KEYS, TYPES } from "./listings";
import { isISO } from "@/lib/dates";

const csv = (v: string | null) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : undefined);
const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined);

export function parseSearchParams(sp: URLSearchParams): SearchParams {
  const checkIn = sp.get("checkIn"), checkOut = sp.get("checkOut");
  const sort = sp.get("sort");
  return {
    city: sp.get("city") || undefined,
    q: sp.get("q")?.slice(0, 60) || undefined,
    type: csv(sp.get("type"))?.filter((t) => (TYPES as readonly string[]).includes(t)),
    amenities: csv(sp.get("amenities"))?.filter((a) => (AMENITY_KEYS as readonly string[]).includes(a)),
    checkIn: isISO(checkIn) && isISO(checkOut) && checkIn < checkOut ? checkIn : undefined,
    checkOut: isISO(checkIn) && isISO(checkOut) && checkIn < checkOut ? checkOut : undefined,
    guests: num(sp.get("guests")),
    minPrice: num(sp.get("minPrice")),
    maxPrice: num(sp.get("maxPrice")),
    rooms: num(sp.get("rooms")),
    instant: sp.get("instant") === "1",
    discount: sp.get("discount") === "1",
    fair: sp.get("fair") === "1",
    ids: csv(sp.get("ids"))?.map(Number).filter((n) => Number.isInteger(n) && n > 0),
    brand: sp.get("brand") || undefined,
    tag: sp.get("tag") || undefined,
    sort: (["recommended", "price_asc", "price_desc", "rating", "popular"] as const).find((s) => s === sort),
    page: num(sp.get("page")),
    pageSize: num(sp.get("pageSize")),
  };
}

export const bookingInput = z.object({
  listingId: z.number().int().positive(),
  unitId: z.number().int().positive().nullish(),
  checkIn: z.string().refine(isISO, "invalid date"),
  checkOut: z.string().refine(isISO, "invalid date"),
  guests: z.number().int().min(1).max(50),
});

export const listingInput = z.object({
  type: z.enum(TYPES),
  title_fa: z.string().trim().min(3).max(120),
  title_en: z.string().trim().min(3).max(120),
  description_fa: z.string().trim().max(3000).default(""),
  description_en: z.string().trim().max(3000).default(""),
  city_slug: z.string().min(2),
  rooms: z.number().int().min(0).max(30),
  area: z.number().int().min(10).max(5000).nullish(),
  capacity_std: z.number().int().min(1).max(50),
  capacity_max: z.number().int().min(1).max(80),
  base_price: z.number().int().min(100000).max(500_000_000),
  weekend_price: z.number().int().min(100000).max(500_000_000).nullish(),
  extra_person_fee: z.number().int().min(0).max(50_000_000).default(0),
  discount_percent: z.number().int().min(0).max(70).default(0),
  instant_book: z.boolean().default(false),
  cancellation_policy: z.enum(["flexible", "moderate", "strict"]).default("moderate"),
  amenities: z.array(z.enum(AMENITY_KEYS)).max(30).default([]),
}).refine((v) => v.capacity_max >= v.capacity_std, { message: "capacity_max must be >= capacity_std", path: ["capacity_max"] });

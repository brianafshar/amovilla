import type Database from "better-sqlite3";
import { getDb } from "./db";
import { quote, type PricingSource } from "@/lib/pricing";
import { addDays, diffNights, eachNight, todayISO } from "@/lib/dates";

export const AMENITY_KEYS = [
  "wifi","parking","ac","heating","pool","jacuzzi","hotspring","barbecue","fireplace",
  "sauna","kitchen","tv","sea_view","forest_view","pets","washer","gazebo","playground",
] as const;
export const TYPES = ["villa", "cottage", "apartment", "suite", "ecotourism", "complex"] as const;

export interface ListingCardData {
  id: number;
  type: string;
  title_fa: string; title_en: string;
  city_slug: string;
  city_fa: string; city_en: string;
  province_fa: string; province_en: string;
  brand_slug: string | null; brand_fa: string | null; brand_en: string | null;
  rooms: number;
  capacity_std: number; capacity_max: number;
  units_count: number;
  unit_capacity: number;
  base_price: number;
  discount_percent: number;
  instant_book: boolean;
  fair_price: boolean;
  rating_avg: number;
  review_count: number;
  scene: string;
  seed: string;
  // present when searching with dates
  nights?: number;
  total?: number;
  avg_night?: number;
}

const CARD_SELECT = `
  l.id, l.type, l.title_fa, l.title_en, l.city_slug, c.name_fa AS city_fa, c.name_en AS city_en,
  c.province_fa, c.province_en, l.brand_slug, l.brand_fa, l.brand_en, l.rooms, l.capacity_std, l.capacity_max,
  l.base_price, l.discount_percent, l.instant_book, l.fair_price, l.rating_avg, l.review_count, l.scene, l.seed,
  (SELECT COUNT(*) FROM listing_units u WHERE u.listing_id = l.id) AS units_count,
  COALESCE((SELECT MAX(u.capacity_std) FROM listing_units u WHERE u.listing_id = l.id), l.capacity_std) AS unit_capacity
  FROM listings l JOIN cities c ON c.slug = l.city_slug`;

type Raw = Omit<ListingCardData, "instant_book" | "fair_price"> & { instant_book: number; fair_price: number };
const toCard = (r: Raw): ListingCardData => ({ ...r, instant_book: !!r.instant_book, fair_price: !!r.fair_price });

/* ───────────── availability ───────────── */

/** bookings that hold dates: confirmed, completed, awaiting host, or awaiting payment and not expired */
const ACTIVE_BOOKING = `(b.status IN ('confirmed','completed','pending_host') OR (b.status = 'pending_payment' AND b.expires_at > @now))`;

/** Set of unavailable NIGHTS for a listing (or one unit of a complex) within [from, to). */
export function unavailableNights(db: Database.Database, listingId: number, unitId: number | null, from: string, to: string): Set<string> {
  const out = new Set<string>();
  const blocked = db.prepare("SELECT date FROM calendar_days WHERE listing_id = ? AND blocked = 1 AND date >= ? AND date < ?").all(listingId, from, to) as { date: string }[];
  blocked.forEach((r) => out.add(r.date));
  const bookings = db
    .prepare(
      `SELECT check_in, check_out FROM bookings b
       WHERE b.listing_id = @listing AND (@unit IS NULL OR b.unit_id IS NULL OR b.unit_id = @unit)
         AND ${ACTIVE_BOOKING} AND b.check_in < @to AND b.check_out > @from`,
    )
    .all({ listing: listingId, unit: unitId, now: Date.now(), from, to }) as { check_in: string; check_out: string }[];
  for (const b of bookings) for (const d of eachNight(b.check_in, b.check_out)) if (d >= from && d < to) out.add(d);
  return out;
}

export function isAvailable(db: Database.Database, listingId: number, unitId: number | null, checkIn: string, checkOut: string) {
  return unavailableNights(db, listingId, unitId, checkIn, checkOut).size === 0;
}

function overridesFor(db: Database.Database, listingId: number, from: string, to: string) {
  const rows = db.prepare("SELECT date, price_override FROM calendar_days WHERE listing_id = ? AND price_override IS NOT NULL AND date >= ? AND date < ?").all(listingId, from, to) as { date: string; price_override: number }[];
  return Object.fromEntries(rows.map((r) => [r.date, r.price_override]));
}

interface ListingPricingRow extends PricingSource { id: number; type: string }
export interface UnitRow {
  id: number; listing_id: number; name_fa: string; name_en: string; rooms: number;
  capacity_std: number; capacity_max: number; base_price: number; weekend_price: number | null; extra_person_fee: number;
}

/** Quote for a listing (and unit for complexes). Applies host price overrides. */
export function quoteFor(db: Database.Database, listingId: number, unitId: number | null, checkIn: string, checkOut: string, guests: number) {
  const l = db.prepare("SELECT id, type, base_price, weekend_price, extra_person_fee, capacity_std, capacity_max, discount_percent, min_nights FROM listings WHERE id = ?").get(listingId) as ListingPricingRow | undefined;
  if (!l) return null;
  let src: PricingSource = l;
  if (l.type === "complex") {
    const u = db.prepare("SELECT * FROM listing_units WHERE id = ? AND listing_id = ?").get(unitId ?? -1, listingId) as UnitRow | undefined;
    if (!u) return null;
    src = { ...l, base_price: u.base_price, weekend_price: u.weekend_price, extra_person_fee: u.extra_person_fee, capacity_std: u.capacity_std, capacity_max: u.capacity_max };
  }
  return quote(src, checkIn, checkOut, guests, overridesFor(db, listingId, checkIn, checkOut));
}

/* ───────────── search ───────────── */

export interface SearchParams {
  city?: string;
  q?: string;
  type?: string[];
  amenities?: string[];
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  rooms?: number;
  instant?: boolean;
  discount?: boolean;
  fair?: boolean;
  brand?: string;
  tag?: string;
  sort?: "recommended" | "price_asc" | "price_desc" | "rating" | "popular";
  page?: number;
  pageSize?: number;
  ids?: number[];
  hostId?: number;
}

export function searchListings(p: SearchParams): { items: ListingCardData[]; total: number; page: number; pageSize: number } {
  const db = getDb();
  const where: string[] = ["l.status = 'approved'"];
  const args: Record<string, unknown> = {};
  if (p.city) { where.push("l.city_slug = @city"); args.city = p.city; }
  if (p.q) {
    where.push("(l.title_fa LIKE @q OR l.title_en LIKE @q OR c.name_fa LIKE @q OR c.name_en LIKE @q OR l.brand_fa LIKE @q OR l.brand_en LIKE @q)");
    args.q = `%${p.q}%`;
  }
  if (p.type?.length) {
    where.push(`l.type IN (${p.type.map((_, i) => `@t${i}`).join(",")})`);
    p.type.forEach((t, i) => (args[`t${i}`] = t));
  }
  if (p.amenities?.length) {
    p.amenities.forEach((a, i) => {
      where.push(`EXISTS (SELECT 1 FROM listing_amenities a WHERE a.listing_id = l.id AND a.amenity = @a${i})`);
      args[`a${i}`] = a;
    });
  }
  if (p.rooms) { where.push("l.rooms >= @rooms"); args.rooms = p.rooms; }
  if (p.minPrice) { where.push("(l.base_price * (100 - l.discount_percent) / 100) >= @minp"); args.minp = p.minPrice; }
  if (p.maxPrice) { where.push("(l.base_price * (100 - l.discount_percent) / 100) <= @maxp"); args.maxp = p.maxPrice; }
  if (p.instant) where.push("l.instant_book = 1");
  if (p.discount) where.push("l.discount_percent > 0");
  if (p.fair) where.push("l.fair_price = 1");
  if (p.brand) { where.push("l.brand_slug = @brand"); args.brand = p.brand; }
  if (p.tag) { where.push("(',' || l.tags || ',') LIKE @tag"); args.tag = `%,${p.tag},%`; }
  if (p.guests) { where.push("l.capacity_max >= @guests"); args.guests = p.guests; }
  if (p.ids) {
    if (!p.ids.length) return { items: [], total: 0, page: 1, pageSize: p.pageSize ?? 12 };
    where.push(`l.id IN (${p.ids.map((n) => Number(n)).join(",")})`);
  }
  if (p.hostId) { where.push("l.host_id = @host"); args.host = p.hostId; }

  const order: Record<string, string> = {
    recommended: "l.fair_price DESC, l.popularity DESC, l.rating_avg DESC",
    popular: "l.popularity DESC",
    rating: "l.rating_avg DESC, l.review_count DESC",
    price_asc: "(l.base_price * (100 - l.discount_percent)) ASC",
    price_desc: "(l.base_price * (100 - l.discount_percent)) DESC",
  };
  const sql = `SELECT ${CARD_SELECT} WHERE ${where.join(" AND ")} ORDER BY ${order[p.sort ?? "recommended"] ?? order.recommended}, l.id DESC`;
  let rows = (db.prepare(sql).all(args) as Raw[]).map(toCard);

  const dated = !!(p.checkIn && p.checkOut && diffNights(p.checkIn, p.checkOut) > 0);
  if (dated) {
    const guests = p.guests ?? 1;
    const out: ListingCardData[] = [];
    for (const r of rows) {
      let best: { total: number; avg: number; nights: number } | null = null;
      const units = r.type === "complex" ? (db.prepare("SELECT id FROM listing_units WHERE listing_id = ?").all(r.id) as { id: number }[]).map((u) => u.id) : [null];
      for (const uid of units) {
        if (!isAvailable(db, r.id, uid, p.checkIn!, p.checkOut!)) continue;
        const q = quoteFor(db, r.id, uid, p.checkIn!, p.checkOut!, guests);
        if (q?.ok && (!best || q.total < best.total)) best = { total: q.total, avg: q.avgPerNight, nights: q.nights };
      }
      if (best) out.push({ ...r, total: best.total, avg_night: best.avg, nights: best.nights });
    }
    rows = out;
    if (p.sort === "price_asc") rows.sort((a, b) => a.total! - b.total!);
    if (p.sort === "price_desc") rows.sort((a, b) => b.total! - a.total!);
  }

  const pageSize = Math.min(p.pageSize ?? 12, 48);
  const page = Math.max(p.page ?? 1, 1);
  return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize };
}

export function favoriteIds(userId: number | null | undefined): Set<number> {
  if (!userId) return new Set();
  const rows = getDb().prepare("SELECT listing_id FROM favorites WHERE user_id = ?").all(userId) as { listing_id: number }[];
  return new Set(rows.map((r) => r.listing_id));
}

/* ───────────── detail ───────────── */

export function getListingDetail(id: number) {
  const db = getDb();
  const raw = db.prepare(`SELECT ${CARD_SELECT} WHERE l.id = ?`).get(id) as Raw | undefined;
  if (!raw) return null;
  const extra = db
    .prepare(
      `SELECT l.host_id, l.description_fa, l.description_en, l.area, l.lat, l.lng, l.weekend_price, l.extra_person_fee, l.min_nights,
              l.pets_allowed, l.parties_allowed, l.cancellation_policy, l.status, u.name AS host_name, u.mobile AS host_mobile
       FROM listings l JOIN users u ON u.id = l.host_id WHERE l.id = ?`,
    )
    .get(id) as {
      host_id: number; description_fa: string; description_en: string; area: number | null; lat: number | null; lng: number | null;
      weekend_price: number | null; extra_person_fee: number; min_nights: number; pets_allowed: number; parties_allowed: number;
      cancellation_policy: string; status: string; host_name: string | null; host_mobile: string;
    };
  const amenities = (db.prepare("SELECT amenity FROM listing_amenities WHERE listing_id = ?").all(id) as { amenity: string }[]).map((a) => a.amenity);
  const units = db.prepare("SELECT * FROM listing_units WHERE listing_id = ? ORDER BY base_price").all(id) as UnitRow[];
  const reviews = db
    .prepare(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name FROM reviews r JOIN users u ON u.id = r.user_id
       WHERE r.listing_id = ? ORDER BY r.id DESC LIMIT 20`,
    )
    .all(id) as { id: number; rating: number; comment: string; created_at: string; name: string | null }[];
  const { host_mobile: _m, host_name, ...rest } = extra;
  void _m;
  return {
    ...toCard(raw),
    ...rest,
    pets_allowed: !!rest.pets_allowed,
    parties_allowed: !!rest.parties_allowed,
    host_display: (host_name ?? "").split(" ")[0] || "Host",
    amenities,
    units,
    reviews: reviews.map((r) => ({ ...r, name: (r.name ?? "").split(" ")[0] || "Guest" })),
    images: [0, 1, 2, 3, 4].map((i) => (i === 0 ? raw.seed : `${raw.seed}~${i}`)),
  };
}
export type ListingDetail = NonNullable<ReturnType<typeof getListingDetail>>;

export function availabilityWindow(listingId: number, unitId: number | null, from: string, days = 400) {
  const to = addDays(from, days);
  return [...unavailableNights(getDb(), listingId, unitId, from, to)].sort();
}

export function similarListings(l: { id: number; city_slug: string; type: string }, limit = 8) {
  const rows = getDb()
    .prepare(`SELECT ${CARD_SELECT} WHERE l.status='approved' AND l.id != ? AND (l.city_slug = ? OR l.type = ?) ORDER BY (l.city_slug = ?) DESC, l.popularity DESC LIMIT ?`)
    .all(l.id, l.city_slug, l.type, l.city_slug, limit) as Raw[];
  return rows.map(toCard);
}

/* ───────────── home page data ───────────── */

export interface HomeSection {
  id: number; slug: string; kind: "listings" | "cities" | "brands" | "chips";
  title_fa: string; title_en: string; subtitle_fa: string; subtitle_en: string;
  see_all_href: string | null; theme: "white" | "warm";
  listings?: ListingCardData[];
  cities?: { slug: string; name_fa: string; name_en: string; province_fa: string; province_en: string; kind: string; count: number }[];
  brands?: { slug: string; brand_fa: string; brand_en: string; city_fa: string; city_en: string; seed: string; scene: string; count: number; min_price: number }[];
}

export function getHomeSections(): HomeSection[] {
  const db = getDb();
  const rows = db.prepare("SELECT * FROM home_sections WHERE active = 1 ORDER BY ord").all() as (Omit<HomeSection, "listings" | "cities" | "brands"> & { query: string })[];
  return rows.map(({ query, ...s }) => {
    const q = JSON.parse(query || "{}") as Record<string, unknown>;
    if (s.kind === "listings") {
      const res = searchListings({
        city: q.city as string | undefined, type: q.type as string[] | undefined, amenities: q.amenities as string[] | undefined,
        tag: q.tag as string | undefined, fair: q.fair as boolean | undefined, sort: (q.sort as SearchParams["sort"]) ?? "recommended", pageSize: 12,
      });
      return { ...s, listings: res.items };
    }
    if (s.kind === "cities" || s.kind === "chips") {
      const slugs = (q.slugs as string[] | undefined) ?? [];
      const cities = slugs
        .map((slug) => db.prepare(`SELECT c.slug, c.name_fa, c.name_en, c.province_fa, c.province_en, c.kind,
              (SELECT COUNT(*) FROM listings l WHERE l.city_slug = c.slug AND l.status='approved') AS count FROM cities c WHERE c.slug = ?`).get(slug))
        .filter(Boolean) as HomeSection["cities"];
      return { ...s, cities };
    }
    const brandSlugs = (q.slugs as string[] | undefined) ?? [];
    const brands = brandSlugs
      .map((slug) =>
        db.prepare(`SELECT l.brand_slug AS slug, l.brand_fa, l.brand_en, c.name_fa AS city_fa, c.name_en AS city_en,
            MIN(l.seed) AS seed, MIN(l.scene) AS scene, COUNT(*) AS count, MIN(l.base_price) AS min_price
            FROM listings l JOIN cities c ON c.slug = l.city_slug WHERE l.brand_slug = ? AND l.status='approved' GROUP BY l.brand_slug`).get(slug),
      )
      .filter(Boolean) as HomeSection["brands"];
    return { ...s, brands };
  });
}

export function getCategories() {
  return getDb().prepare("SELECT * FROM categories ORDER BY ord").all() as {
    id: number; slug: string; title_fa: string; title_en: string; badge_fa: string | null; badge_en: string | null; icon: string; href: string;
  }[];
}

export function getCities() {
  return getDb().prepare(`SELECT c.*, (SELECT COUNT(*) FROM listings l WHERE l.city_slug = c.slug AND l.status='approved') AS count FROM cities c ORDER BY c.ord`).all() as {
    slug: string; name_fa: string; name_en: string; province_fa: string; province_en: string; region: string; kind: string; count: number;
  }[];
}
export function getCity(slug: string) {
  return getCities().find((c) => c.slug === slug) ?? null;
}
export { todayISO };

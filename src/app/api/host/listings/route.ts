import { ok, readJson, route, HttpError } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { listingInput } from "@/server/params";
import { searchListings } from "@/server/listings";
import crypto from "node:crypto";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const u = await requireUser(["host"]);
  const db = getDb();
  const rows = db.prepare(`SELECT l.id, l.type, l.title_fa, l.title_en, l.status, l.base_price, l.seed, l.scene, l.rating_avg, l.review_count, c.name_fa AS city_fa, c.name_en AS city_en
      FROM listings l JOIN cities c ON c.slug = l.city_slug WHERE l.host_id = ? ORDER BY l.id DESC`).all(u.id);
  void searchListings;
  return ok({ listings: rows });
});

export const POST = route(async (req: Request) => {
  const u = await requireUser(["host"]);
  const v = listingInput.parse(await readJson(req));
  const db = getDb();
  const city = db.prepare("SELECT slug, kind FROM cities WHERE slug = ?").get(v.city_slug) as { slug: string; kind: string } | undefined;
  if (!city) throw new HttpError(400, "unknown_city");
  const scene = v.type === "cottage" ? "forest" : v.type === "apartment" || v.type === "suite" ? "city" : city.kind;
  const id = db.transaction(() => {
    const r = db.prepare(`INSERT INTO listings (host_id,type,title_fa,title_en,description_fa,description_en,city_slug,rooms,area,capacity_std,capacity_max,base_price,weekend_price,
        extra_person_fee,discount_percent,instant_book,cancellation_policy,status,scene,seed)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?,?)`).run(
      u.id, v.type, v.title_fa, v.title_en, v.description_fa, v.description_en, v.city_slug, v.rooms, v.area ?? null, v.capacity_std, v.capacity_max,
      v.base_price, v.weekend_price ?? null, v.extra_person_fee, v.discount_percent, v.instant_book ? 1 : 0, v.cancellation_policy, scene,
      `${v.city_slug}-${crypto.randomBytes(3).toString("hex")}`);
    const lid = r.lastInsertRowid as number;
    const ins = db.prepare("INSERT OR IGNORE INTO listing_amenities (listing_id, amenity) VALUES (?,?)");
    v.amenities.forEach((a) => ins.run(lid, a));
    return lid;
  })();
  return ok({ id, status: "pending" }, { status: 201 });
});

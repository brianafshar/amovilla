import { ok, route } from "@/server/http";
import { getDb } from "@/server/db";
export const dynamic = "force-dynamic";
/** GET ?q= → matching cities and stays for the destination autocomplete */
export const GET = route(async (req: Request) => {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 40);
  const db = getDb();
  const like = `%${q}%`;
  const cities = db.prepare(`SELECT c.slug, c.name_fa, c.name_en, c.province_fa, c.province_en,
      (SELECT COUNT(*) FROM listings l WHERE l.city_slug = c.slug AND l.status='approved') AS count
      FROM cities c WHERE ? = '' OR c.name_fa LIKE ? OR c.name_en LIKE ? OR c.province_fa LIKE ? OR c.province_en LIKE ?
      ORDER BY count DESC LIMIT 8`).all(q, like, like, like, like);
  const stays = q
    ? db.prepare(`SELECT l.id, l.title_fa, l.title_en, c.name_fa AS city_fa, c.name_en AS city_en FROM listings l JOIN cities c ON c.slug = l.city_slug
        WHERE l.status='approved' AND (l.title_fa LIKE ? OR l.title_en LIKE ?) LIMIT 4`).all(like, like)
    : [];
  return ok({ cities, stays });
});

import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
export const dynamic = "force-dynamic";
export const GET = route(async (req: Request) => {
  await requireUser(["admin"]);
  const status = new URL(req.url).searchParams.get("status") ?? "pending";
  const rows = getDb().prepare(`SELECT l.id, l.type, l.title_fa, l.title_en, l.status, l.base_price, l.seed, l.scene, c.name_fa AS city_fa, c.name_en AS city_en, u.name AS host_name
      FROM listings l JOIN cities c ON c.slug = l.city_slug JOIN users u ON u.id = l.host_id WHERE l.status = ? ORDER BY l.id DESC LIMIT 100`).all(status);
  return ok({ listings: rows });
});

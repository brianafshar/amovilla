import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getBookingForUser } from "@/server/bookings";
import { getDb } from "@/server/db";
export const dynamic = "force-dynamic";
export const GET = route(async (_: Request, { params }: { params: { code: string } }) => {
  const u = await requireUser();
  const b = getBookingForUser(params.code, u.id);
  const l = getDb().prepare(`SELECT l.id, l.title_fa, l.title_en, l.type, l.seed, l.scene, l.cancellation_policy, c.name_fa AS city_fa, c.name_en AS city_en
      FROM listings l JOIN cities c ON c.slug = l.city_slug WHERE l.id = ?`).get(b.listing_id);
  const unit = b.unit_id ? getDb().prepare("SELECT name_fa, name_en FROM listing_units WHERE id = ?").get(b.unit_id) : null;
  return ok({ booking: { ...b, breakdown: JSON.parse(b.breakdown) }, listing: l, unit, wallet_balance: u.wallet_balance });
});

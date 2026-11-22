import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { listBookingsForHost } from "@/server/bookings";
import { getDb } from "@/server/db";
export const dynamic = "force-dynamic";
export const GET = route(async () => {
  const u = await requireUser(["host"]);
  const bookings = listBookingsForHost(u.id).map(({ breakdown: _b, guest_mobile: _m, ...b }) => { void _b; void _m; return b; });
  const earnings = (getDb().prepare(`SELECT COALESCE(SUM(b.total),0) s FROM bookings b JOIN listings l ON l.id = b.listing_id WHERE l.host_id = ? AND b.status IN ('confirmed','completed')`).get(u.id) as { s: number }).s;
  return ok({ bookings, earnings });
});

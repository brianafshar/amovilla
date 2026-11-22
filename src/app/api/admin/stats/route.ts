import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
export const dynamic = "force-dynamic";
export const GET = route(async () => {
  await requireUser(["admin"]);
  const db = getDb();
  const c = (sql: string) => (db.prepare(sql).get() as { c: number }).c;
  return ok({
    users: c("SELECT COUNT(*) c FROM users"),
    listings: c("SELECT COUNT(*) c FROM listings WHERE status='approved'"),
    pending: c("SELECT COUNT(*) c FROM listings WHERE status='pending'"),
    bookings: c("SELECT COUNT(*) c FROM bookings WHERE status IN ('confirmed','completed')"),
  });
});

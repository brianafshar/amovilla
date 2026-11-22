import { z } from "zod";
import { ok, readJson, route, HttpError } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { isISO, todayISO, addDays } from "@/lib/dates";
import { unavailableNights } from "@/server/listings";
export const dynamic = "force-dynamic";

function own(listingId: number, userId: number, role: string) {
  const l = getDb().prepare("SELECT id, host_id, base_price, weekend_price FROM listings WHERE id = ?").get(listingId) as { id: number; host_id: number; base_price: number; weekend_price: number | null } | undefined;
  if (!l || (l.host_id !== userId && role !== "admin")) throw new HttpError(404, "not_found");
  return l;
}

/** GET → { base_price, weekend_price, days: { "YYYY-MM-DD": { blocked, price, booked } } } for the next ~13 months */
export const GET = route(async (_: Request, { params }: { params: { id: string } }) => {
  const u = await requireUser(["host"]);
  const l = own(Number(params.id), u.id, u.role);
  const from = todayISO(), to = addDays(from, 400);
  const db = getDb();
  const rows = db.prepare("SELECT date, blocked, price_override FROM calendar_days WHERE listing_id = ? AND date >= ? AND date < ?").all(l.id, from, to) as { date: string; blocked: number; price_override: number | null }[];
  const days: Record<string, { blocked: boolean; price: number | null; booked: boolean }> = {};
  rows.forEach((r) => (days[r.date] = { blocked: !!r.blocked, price: r.price_override, booked: false }));
  // booked = held by a booking (blocked flag excluded): derive by comparing with host-blocked days
  const all = unavailableNights(db, l.id, null, from, to);
  all.forEach((d) => {
    if (!days[d]?.blocked) days[d] = { blocked: false, price: days[d]?.price ?? null, booked: true };
  });
  return ok({ base_price: l.base_price, weekend_price: l.weekend_price, days });
});

/** PUT {dates:[…], action:"block"|"open"|"price"|"clear_price", price?} */
export const PUT = route(async (req: Request, { params }: { params: { id: string } }) => {
  const u = await requireUser(["host"]);
  const l = own(Number(params.id), u.id, u.role);
  const b = z.object({
    dates: z.array(z.string().refine(isISO)).min(1).max(400),
    action: z.enum(["block", "open", "price", "clear_price"]),
    price: z.number().int().min(100000).max(500_000_000).optional(),
  }).parse(await readJson(req));
  if (b.action === "price" && !b.price) throw new HttpError(400, "price_required");
  const db = getDb();
  db.transaction(() => {
    for (const d of b.dates) {
      db.prepare("INSERT OR IGNORE INTO calendar_days (listing_id, date) VALUES (?,?)").run(l.id, d);
      if (b.action === "block") db.prepare("UPDATE calendar_days SET blocked = 1 WHERE listing_id = ? AND date = ?").run(l.id, d);
      if (b.action === "open") db.prepare("UPDATE calendar_days SET blocked = 0 WHERE listing_id = ? AND date = ?").run(l.id, d);
      if (b.action === "price") db.prepare("UPDATE calendar_days SET price_override = ? WHERE listing_id = ? AND date = ?").run(b.price, l.id, d);
      if (b.action === "clear_price") db.prepare("UPDATE calendar_days SET price_override = NULL WHERE listing_id = ? AND date = ?").run(l.id, d);
    }
  })();
  return ok({ ok: true });
});

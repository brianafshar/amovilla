import { ok, route, HttpError } from "@/server/http";
import { getDb } from "@/server/db";
import { isAvailable, quoteFor } from "@/server/listings";
import { isISO, todayISO } from "@/lib/dates";
export const dynamic = "force-dynamic";
/** GET ?checkIn&checkOut&guests&unit → price breakdown + availability */
export const GET = route(async (req: Request, { params }: { params: { id: string } }) => {
  const sp = new URL(req.url).searchParams;
  const ci = sp.get("checkIn"), co = sp.get("checkOut");
  if (!isISO(ci) || !isISO(co)) throw new HttpError(400, "invalid_dates");
  const guests = Number(sp.get("guests") ?? 1) || 1;
  const unit = sp.get("unit") ? Number(sp.get("unit")) : null;
  const id = Number(params.id);
  const q = quoteFor(getDb(), id, unit, ci, co, guests);
  if (!q) throw new HttpError(404, "not_found");
  const available = ci >= todayISO() && isAvailable(getDb(), id, unit, ci, co);
  return ok({ ...q, available });
});

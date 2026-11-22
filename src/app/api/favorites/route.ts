import { z } from "zod";
import { ok, readJson, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
import { favoriteIds } from "@/server/listings";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const u = await requireUser();
  return ok({ ids: [...favoriteIds(u.id)] });
});
/** POST {listingId} toggles favorite and returns the new state */
export const POST = route(async (req: Request) => {
  const u = await requireUser();
  const { listingId } = z.object({ listingId: z.number().int().positive() }).parse(await readJson(req));
  const db = getDb();
  const has = db.prepare("SELECT 1 FROM favorites WHERE user_id = ? AND listing_id = ?").get(u.id, listingId);
  if (has) db.prepare("DELETE FROM favorites WHERE user_id = ? AND listing_id = ?").run(u.id, listingId);
  else if (db.prepare("SELECT 1 FROM listings WHERE id = ? AND status='approved'").get(listingId)) db.prepare("INSERT INTO favorites (user_id, listing_id) VALUES (?,?)").run(u.id, listingId);
  return ok({ favorite: !has });
});

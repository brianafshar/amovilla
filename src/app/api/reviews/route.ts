import { z } from "zod";
import { ok, readJson, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { addReview } from "@/server/bookings";
export const POST = route(async (req: Request) => {
  const u = await requireUser();
  const b = z.object({ code: z.string(), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1500).default("") }).parse(await readJson(req));
  addReview(u.id, b.code, b.rating, b.comment);
  return ok({ ok: true }, { status: 201 });
});

import { z } from "zod";
import { ok, readJson, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { hostDecision } from "@/server/bookings";
/** POST {accept: boolean} – approve or decline a request-to-book */
export const POST = route(async (req: Request, { params }: { params: { code: string } }) => {
  const u = await requireUser(["host"]);
  const { accept } = z.object({ accept: z.boolean() }).parse(await readJson(req));
  return ok({ booking: hostDecision(u.id, params.code, accept) });
});

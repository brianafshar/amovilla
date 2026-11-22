import { z } from "zod";
import { ok, readJson, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { payBooking } from "@/server/bookings";
export const POST = route(async (req: Request, { params }: { params: { code: string } }) => {
  const u = await requireUser();
  const { method } = z.object({ method: z.enum(["gateway", "wallet"]) }).parse(await readJson(req));
  return ok({ booking: payBooking(u.id, params.code, method) });
});

import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { cancelBooking } from "@/server/bookings";
export const POST = route(async (_: Request, { params }: { params: { code: string } }) => {
  const u = await requireUser();
  return ok({ booking: cancelBooking(u.id, params.code) });
});

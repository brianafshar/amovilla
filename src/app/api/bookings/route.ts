import { ok, readJson, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { createBooking, listBookingsForGuest } from "@/server/bookings";
import { bookingInput } from "@/server/params";
export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const u = await requireUser();
  return ok({ bookings: listBookingsForGuest(u.id).map((b) => ({ ...b, breakdown: JSON.parse(b.breakdown || "{}"), reviewed: !!b.reviewed })) });
});
export const POST = route(async (req: Request) => {
  const u = await requireUser();
  const input = bookingInput.parse(await readJson(req));
  const b = createBooking(u.id, input);
  return ok({ booking: { ...b, breakdown: JSON.parse(b.breakdown) } }, { status: 201 });
});

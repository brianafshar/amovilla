import { ok, route } from "@/server/http";
import { availabilityWindow } from "@/server/listings";
import { isISO, todayISO } from "@/lib/dates";
export const dynamic = "force-dynamic";
/** GET ?unit=ID&from=YYYY-MM-DD → { unavailable: ["YYYY-MM-DD", …] } (unavailable NIGHTS, next ~13 months) */
export const GET = route(async (req: Request, { params }: { params: { id: string } }) => {
  const sp = new URL(req.url).searchParams;
  const from = sp.get("from");
  const unit = sp.get("unit");
  return ok({ unavailable: availabilityWindow(Number(params.id), unit ? Number(unit) : null, isISO(from) && from >= todayISO() ? from : todayISO()) });
});

import { ok, route, HttpError } from "@/server/http";
import { getListingDetail } from "@/server/listings";
import { getUser } from "@/server/auth";
export const dynamic = "force-dynamic";
export const GET = route(async (_: Request, { params }: { params: { id: string } }) => {
  const l = getListingDetail(Number(params.id));
  if (!l) throw new HttpError(404, "not_found");
  if (l.status !== "approved") {
    const u = await getUser();
    if (!u || (u.id !== l.host_id && u.role !== "admin")) throw new HttpError(404, "not_found");
  }
  return ok(l);
});

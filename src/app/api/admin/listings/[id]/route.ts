import { z } from "zod";
import { ok, readJson, route, HttpError } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
export const POST = route(async (req: Request, { params }: { params: { id: string } }) => {
  await requireUser(["admin"]);
  const { status } = z.object({ status: z.enum(["approved", "rejected", "pending"]) }).parse(await readJson(req));
  const r = getDb().prepare("UPDATE listings SET status = ? WHERE id = ?").run(status, Number(params.id));
  if (!r.changes) throw new HttpError(404, "not_found");
  return ok({ ok: true });
});

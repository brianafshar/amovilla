import { z } from "zod";
import { ok, readJson, route } from "@/server/http";
import { getDb } from "@/server/db";
export const POST = route(async (req: Request) => {
  const { email } = z.object({ email: z.string().trim().toLowerCase().email().max(120) }).parse(await readJson(req));
  getDb().prepare("INSERT OR IGNORE INTO newsletter (email) VALUES (?)").run(email);
  return ok({ ok: true });
});

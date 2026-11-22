import { z } from "zod";
import { ok, readJson, route, HttpError } from "@/server/http";
import { normalizeMobile, setSession, verifyOtp } from "@/server/auth";

export const POST = route(async (req: Request) => {
  const b = z.object({ mobile: z.string().max(20), code: z.string().regex(/^\d{5}$/), name: z.string().max(80).optional() }).parse(await readJson(req));
  const m = normalizeMobile(b.mobile);
  if (!m) throw new HttpError(400, "invalid_mobile");
  const user = verifyOtp(m, b.code, b.name);
  await setSession(user.id);
  return ok({ user });
});

import { z } from "zod";
import { ok, readJson, route, HttpError } from "@/server/http";
import { issueOtp, normalizeMobile } from "@/server/auth";

export const POST = route(async (req: Request) => {
  const { mobile } = z.object({ mobile: z.string().max(20) }).parse(await readJson(req));
  const m = normalizeMobile(mobile);
  if (!m) throw new HttpError(400, "invalid_mobile");
  const { code, devMode } = issueOtp(m);
  return ok({ ok: true, mobile: m, ...(devMode ? { devCode: code } : {}) });
});

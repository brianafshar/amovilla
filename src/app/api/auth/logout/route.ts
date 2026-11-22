import { ok, route } from "@/server/http";
import { clearSession } from "@/server/auth";
export const POST = route(async () => { clearSession(); return ok({ ok: true }); });

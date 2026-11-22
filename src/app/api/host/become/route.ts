import { ok, route } from "@/server/http";
import { requireUser } from "@/server/auth";
import { getDb } from "@/server/db";
export const POST = route(async () => {
  const u = await requireUser();
  if (u.role === "guest") getDb().prepare("UPDATE users SET role = 'host' WHERE id = ?").run(u.id);
  return ok({ role: u.role === "guest" ? "host" : u.role });
});

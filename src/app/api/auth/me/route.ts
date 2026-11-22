import { ok, route } from "@/server/http";
import { getUser } from "@/server/auth";
export const dynamic = "force-dynamic";
export const GET = route(async () => ok({ user: await getUser() }));

import { ok, route } from "@/server/http";
import { getCities } from "@/server/listings";
export const dynamic = "force-dynamic";
export const GET = route(async () => ok({ cities: getCities() }));

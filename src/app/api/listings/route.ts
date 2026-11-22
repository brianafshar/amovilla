import { ok, route } from "@/server/http";
import { searchListings } from "@/server/listings";
import { parseSearchParams } from "@/server/params";
export const dynamic = "force-dynamic";
export const GET = route(async (req: Request) => ok(searchListings(parseSearchParams(new URL(req.url).searchParams))));

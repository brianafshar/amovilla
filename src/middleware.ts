import { NextResponse, type NextRequest } from "next/server";

const LOCALES = ["fa", "en"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const first = pathname.split("/")[1];
  if (LOCALES.includes(first)) return NextResponse.next();
  // No locale prefix: pick from cookie, then Accept-Language, default Persian.
  const cookie = req.cookies.get("amv_locale")?.value;
  const accept = req.headers.get("accept-language") ?? "";
  const locale = cookie && LOCALES.includes(cookie) ? cookie : /^en/i.test(accept) ? "en" : "fa";
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };

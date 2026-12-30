import { NextResponse, type NextRequest } from "next/server";
import { FINALS_HEADER, finalsRoute, isFinalsHost } from "./lib/finalshost";
import { isLiveHost, LIVE_HEADER, liveRoute } from "./lib/livehost";

export function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.delete(LIVE_HEADER);
  headers.delete(FINALS_HEADER);
  const host = req.headers.get("host");
  const finals = isFinalsHost(host);
  if (!finals && !isLiveHost(host)) return NextResponse.next({ request: { headers } });

  headers.set(finals ? FINALS_HEADER : LIVE_HEADER, "1");
  const to = finals ? finalsRoute(req.nextUrl.pathname) : liveRoute(req.nextUrl.pathname);
  if (!to) return NextResponse.next({ request: { headers } });
  const url = req.nextUrl.clone();
  if ("serve" in to) {
    url.pathname = to.serve;
    return NextResponse.rewrite(url, { request: { headers } });
  }
  if ("redirect" in to) {
    url.host = host!; // stay on this address
    url.pathname = to.redirect;
    return NextResponse.redirect(url);
  }
  const main = (process.env.SITE_URL || "https://www.truebowlingtournaments.com").replace(/\/$/, "");
  return NextResponse.redirect(`${main}${to.main}${req.nextUrl.search}`);
}

export const config = {
  // Everything except the app's own files and pictures.
  matcher: ["/((?!_next/|.*\\.[a-z0-9]+$).*)"],
};

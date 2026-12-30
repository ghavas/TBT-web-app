import { NextResponse, type NextRequest } from "next/server";
import { isLiveHost, LIVE_HEADER, liveRoute } from "./lib/livehost";

export function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.delete(LIVE_HEADER);
  if (!isLiveHost(req.headers.get("host"))) return NextResponse.next({ request: { headers } });

  headers.set(LIVE_HEADER, "1");
  const to = liveRoute(req.nextUrl.pathname);
  if (!to) return NextResponse.next({ request: { headers } });
  const url = req.nextUrl.clone();
  if ("serve" in to) {
    url.pathname = to.serve;
    return NextResponse.rewrite(url, { request: { headers } });
  }
  if ("redirect" in to) {
    url.host = req.headers.get("host")!; // stay on the live scoring address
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

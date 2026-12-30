// Live scores have their own address, livescoring.truebowlingtournaments.com. It is the same app: proxy.ts maps
// livescoring.…/<event> to that event's live page, and sends everything else back to the main site.
// LIVE_SCORING_URL turns the move on. While it is empty, links stay on the main site.

// Set by proxy.ts on requests that came in on the live scoring address.
export const LIVE_HEADER = "x-tbt-live-host";

export function isLiveHost(host: string | null | undefined): boolean {
  return /^livescoring\./i.test(host ?? "");
}

export function liveBase(): string {
  return (process.env.LIVE_SCORING_URL || "").trim().replace(/\/+$/, "");
}

// Test events stay on the main site, because only signed-in admins can see them and sign-in lives there.
export function liveHref(t: { slug: string; is_test?: number }): string {
  const base = liveBase();
  return base && !t.is_test ? `${base}/${t.slug}` : `/tournaments/${t.slug}/live`;
}

// What to do with a page asked for on the live scoring address.
export type LiveRoute = { serve: string } | { redirect: string } | { main: string } | null;

export function liveRoute(path: string): LiveRoute {
  if (path === "/") return { serve: "/live" };
  if (path === "/live") return { redirect: "/" };
  if (/^\/api\/tournaments\/[^/]+\/live$/.test(path)) return null; // the scores feed
  if (path === "/af-sr-memorial") return { serve: "/live/af-sr-memorial" }; // the yearly memorial's own page
  const old = path.match(/^\/tournaments\/([^/]+)\/live$/);
  if (old) return { redirect: `/${old[1]}` };
  const event = path.match(/^\/([^/]+)$/);
  if (event) return { serve: `/tournaments/${event[1]}/live` };
  return { main: path };
}

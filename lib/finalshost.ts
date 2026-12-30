// Live streams have their own address, finals.truebowlingtournaments.com. It is the same app: proxy.ts shows the
// /finals page there and sends everything else back to the main site. /finals also works on the main site.
import type { Tournament } from "./types";

// Set by proxy.ts on requests that came in on the finals address.
export const FINALS_HEADER = "x-tbt-finals-host";

export const FINALS_URL = "https://finals.truebowlingtournaments.com";

export function isFinalsHost(host: string | null | undefined): boolean {
  return /^finals\./i.test(host ?? "");
}

// What to do with a page asked for on the finals address.
export function finalsRoute(path: string): { serve: string } | { redirect: string } | { main: string } {
  if (path === "/") return { serve: "/finals" };
  if (path === "/finals") return { redirect: "/" };
  if (path === "/af-sr-memorial") return { serve: "/finals/af-sr-memorial" }; // the yearly memorial's own page
  return { main: path };
}

export function todayInNewYork(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(now);
}

// Events an admin can post a stream for: published, not completed, and not over. An event stays through the day
// after it ends, for finals that run past midnight.
export function streamable<T extends Pick<Tournament, "status" | "start_date" | "end_date">>(list: T[], today: string): T[] {
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  return list.filter((t) => t.status !== "draft" && t.status !== "completed" && (t.end_date || t.start_date) >= yesterday);
}

import type { Tournament } from "./types";

// Yearly events with their own spot in the Tournaments menu. The menu address stays the same every year
// and leads to that year's tournament, found by its name.
export const AF_MEMORIAL = {
  name: "AF Sr. Memorial",
  path: "/af-sr-memorial",
  when: "Every August",
  where: "Boonton Lanes, Boonton, NJ",
  matches: (name: string) => /\baf\s*sr\b.*\bmemorial\b/i.test(name.replace(/[^a-z0-9]+/gi, " ")),
};

// This year's posted event if there is one coming up, and the most recent one before it.
export function annualEditions(list: Tournament[], event: typeof AF_MEMORIAL, today: string) {
  const mine = list.filter((t) => t.status !== "draft" && event.matches(t.name)).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const ahead = (t: Tournament) => (t.end_date ?? t.start_date) >= today && t.status !== "completed";
  return { next: mine.find(ahead) ?? null, last: mine.filter((t) => !ahead(t)).at(-1) ?? null };
}

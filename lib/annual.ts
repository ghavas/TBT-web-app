import type { Tournament } from "./types";

// Yearly events with their own spot in the Tournaments menu. The menu address stays the same every year
// and leads to that year's tournament, found by its name.
export const AF_MEMORIAL = {
  name: "AF Sr. Memorial",
  fullName: "Annual Allan Feid Sr. Memorial Tournament",
  group: "Adult/Youth",
  month: 8,
  // Dates set before the event is posted in Admin. Once it is posted, its own date is used.
  planned: ["2027-08-21"],
  path: "/af-sr-memorial",
  when: "Every August",
  where: "Boonton Lanes, Boonton, NJ",
  matches: (name: string) => /\b(af|allan feid)\s*sr\b.*\bmemorial\b/i.test(name.replace(/[^a-z0-9]+/gi, " ")),
};

// The next August it could be held, for "date to be announced".
export function nextYearFor(event: typeof AF_MEMORIAL, today: string) {
  const [y, m] = today.split("-").map(Number);
  return m <= event.month ? y : y + 1;
}

// The date already set for the next one, if it hasn't passed.
export function plannedDate(event: typeof AF_MEMORIAL, today: string) {
  return event.planned.find((d) => d >= today) ?? null;
}

// Youth, Adult, or Adult/Youth for the yearly event that welcomes both.
export function groupOf(t: { name: string; kind: string; is_doubles?: number }) {
  if (t.is_doubles || AF_MEMORIAL.matches(t.name)) return { label: AF_MEMORIAL.group, tag: "both" };
  return t.kind === "adult" ? { label: "Adult", tag: "adult" } : { label: "Youth", tag: "youth" };
}

// This year's posted event if there is one coming up, and the most recent one before it.
export function annualEditions(list: Tournament[], event: typeof AF_MEMORIAL, today: string) {
  const mine = list.filter((t) => t.status !== "draft" && event.matches(t.name)).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const ahead = (t: Tournament) => (t.end_date ?? t.start_date) >= today && t.status !== "completed";
  return { next: mine.find(ahead) ?? null, last: mine.filter((t) => !ahead(t)).at(-1) ?? null };
}

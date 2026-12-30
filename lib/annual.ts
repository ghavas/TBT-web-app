import type { Tournament } from "./types";

// Yearly events with their own spot in the Tournaments menu. The menu address stays the same every year
// and leads to that year's tournament, found by its name.
export const AF_MEMORIAL = {
  name: "AF Sr. Memorial",
  fullName: "Annual Allan Feid Sr. Memorial Tournament",
  group: "Adult/Jr Doubles", // its own label, in the Adult color; the calendar key stays Youth and Adult
  month: 8,
  firstYear: 2025, // 2027 is the 3rd annual
  // Dates set before the event is posted in Admin. Once it is posted, its own date is used.
  planned: ["2027-08-21"],
  path: "/af-sr-memorial",
  when: "Every August",
  where: "Boonton Lanes, Boonton, NJ",
  matches: (name: string) => /\b(af|allan feid)\s*sr\b.*\bmemorial\b/i.test(name.replace(/[^a-z0-9]+/gi, " ")),
};

// "3rd Annual Allan Feid Sr. Memorial Tournament" for the one held on this date.
export function numberedName(event: typeof AF_MEMORIAL, date: string) {
  const n = Number(date.slice(0, 4)) - event.firstYear + 1;
  if (n < 1) return event.fullName;
  const end = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${end} ${event.fullName}`;
}

// The next August it could be held, for "date to be announced".
export function nextYearFor(event: typeof AF_MEMORIAL, today: string) {
  const [y, m] = today.split("-").map(Number);
  return m <= event.month ? y : y + 1;
}

// The date already set for the next one, if it hasn't passed.
export function plannedDate(event: typeof AF_MEMORIAL, today: string) {
  return event.planned.find((d) => d >= today) ?? null;
}

// Every event is marked Youth or Adult, except the memorial, which says Adult/Jr Doubles.
export function groupOf(t: { kind: string; name: string }) {
  if (t.kind === "adult" && AF_MEMORIAL.matches(t.name)) return { label: AF_MEMORIAL.group, tag: "adult" };
  return t.kind === "adult" ? { label: "Adult", tag: "adult" } : { label: "Youth", tag: "youth" };
}

// This year's posted event if there is one coming up, and the most recent one before it.
export function annualEditions(list: Tournament[], event: typeof AF_MEMORIAL, today: string) {
  const mine = list.filter((t) => t.status !== "draft" && event.matches(t.name)).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const ahead = (t: Tournament) => (t.end_date ?? t.start_date) >= today && t.status !== "completed";
  return { next: mine.find(ahead) ?? null, last: mine.filter((t) => !ahead(t)).at(-1) ?? null };
}

// What the event's own scores and video pages show: the posted event, the date set for one not posted yet, or the
// latest results once it's over. Test events never show there.
export function featuredEdition(list: Tournament[], event: typeof AF_MEMORIAL, today: string) {
  const { next, last } = annualEditions(list.filter((t) => !t.is_test), event, today);
  const planned = plannedDate(event, today);
  const posted = next ?? (planned ? null : last);
  const date = posted?.start_date ?? planned;
  return { posted, date, title: date ? numberedName(event, date) : event.fullName };
}

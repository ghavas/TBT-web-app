import { test } from "node:test";
import assert from "node:assert/strict";
import { AF_MEMORIAL as E, annualEditions, featuredEdition, groupOf, nextYearFor, numberedName, plannedDate } from "../lib/annual.ts";
const t = (name, start_date, status = "open") => ({ name, start_date, end_date: null, status, slug: `${name}-${start_date}` });
test("finds the event however its name is punctuated", () => {
  for (const n of ["AF Sr. Memorial", "2027 AF SR Memorial Tournament", "TEST AF Sr. Memorial", "5th Annual Allan Feid Sr. Memorial Tournament", E.fullName]) assert.ok(E.matches(n), n);
  for (const n of ["Winter Classic", "Memorial Day Open", "Staf Sr Memorial"]) assert.ok(!E.matches(n), n);
});
test("the menu leads to the next posted year, never a draft", () => {
  const list = [t("AF Sr. Memorial", "2028-08-12", "draft"), t("AF Sr. Memorial", "2027-08-14"), t("AF Sr. Memorial", "2026-08-15", "completed"), t("Winter Classic", "2027-01-30")];
  assert.equal(annualEditions(list, E, "2027-01-01").next.start_date, "2027-08-14");
  const after = annualEditions(list, E, "2027-09-01");
  assert.equal(after.next, null); assert.equal(after.last.start_date, "2027-08-14");
});
test("events are marked Adult or Youth, and the year rolls over after August", () => {
  assert.equal(groupOf({ name: E.fullName, kind: "youth" }).label, "Youth");
  assert.equal(groupOf({ name: "Winter Classic", kind: "adult" }).label, "Adult");
  assert.deepEqual(groupOf({ name: E.fullName, kind: "adult" }), { label: "Adult/Jr Doubles", tag: "adult" });
  assert.equal(nextYearFor(E, "2026-12-28"), 2027); assert.equal(nextYearFor(E, "2027-08-31"), 2027); assert.equal(nextYearFor(E, "2027-09-01"), 2028);
});
test("the 2027 date shows until it passes", () => {
  assert.equal(plannedDate(E, "2026-12-28"), "2027-08-21"); assert.equal(plannedDate(E, "2027-08-21"), "2027-08-21"); assert.equal(plannedDate(E, "2027-08-22"), null);
});
test("numbers each year's event", () => {
  assert.equal(numberedName(E, "2027-08-21"), "3rd Annual Allan Feid Sr. Memorial Tournament");
  assert.match(numberedName(E, "2028-08-19"), /^4th /); assert.match(numberedName(E, "2035-08-18"), /^11th /); assert.match(numberedName(E, "2045-08-18"), /^21st /);
});
test("the event's own pages: planned date, then the posted event, then its results", () => {
  const real = t("AF Sr. Memorial", "2027-08-21"), mock = { ...t("TEST AF Sr. Memorial", "2027-08-21"), is_test: 1 };
  const before = featuredEdition([mock], E, "2027-01-01");
  assert.equal(before.posted, null); assert.equal(before.date, "2027-08-21"); assert.match(before.title, /^3rd Annual/);
  assert.equal(featuredEdition([mock, real], E, "2027-08-21").posted, real);
  assert.equal(featuredEdition([mock, real], E, "2027-08-22").posted, real);
});

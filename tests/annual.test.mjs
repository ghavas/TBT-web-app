import { test } from "node:test";
import assert from "node:assert/strict";
import { AF_MEMORIAL as E, annualEditions } from "../lib/annual.ts";
const t = (name, start_date, status = "open") => ({ name, start_date, end_date: null, status, slug: `${name}-${start_date}` });
test("finds the event however its name is punctuated", () => {
  for (const n of ["AF Sr. Memorial", "2027 AF SR Memorial Tournament", "A test: af sr. memorial"]) assert.ok(E.matches(n), n);
  for (const n of ["Winter Classic", "Memorial Day Open", "Staf Sr Memorial"]) assert.ok(!E.matches(n), n);
});
test("the menu leads to the next posted year, never a draft", () => {
  const list = [t("AF Sr. Memorial", "2028-08-12", "draft"), t("AF Sr. Memorial", "2027-08-14"), t("AF Sr. Memorial", "2026-08-15", "completed"), t("Winter Classic", "2027-01-30")];
  assert.equal(annualEditions(list, E, "2027-01-01").next.start_date, "2027-08-14");
  const after = annualEditions(list, E, "2027-09-01");
  assert.equal(after.next, null); assert.equal(after.last.start_date, "2027-08-14");
});

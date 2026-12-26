import { test } from "node:test";
import assert from "node:assert/strict";
import { ageOnAugustFirst, seasonStartYearFor, suggestDivision } from "../lib/format.ts";

const split = ["U12 Boys", "U12 Girls", "U15 Boys", "U15 Girls", "U18 Boys", "U18 Girls", "U20 Boys", "U20 Girls"];
const ageOnly = ["U12", "U15", "U18", "U20"];

test("age is taken on August 1 of the season", () => {
  assert.equal(seasonStartYearFor("2027-03-13"), 2026);
  assert.equal(seasonStartYearFor("2026-12-27"), 2026);
  assert.equal(ageOnAugustFirst("2014-08-01", 2026), 12);
  assert.equal(ageOnAugustFirst("2014-08-02", 2026), 11);
});
test("suggests the youngest age division that fits, boys and girls split", () => {
  assert.equal(suggestDivision(split, 11, "Girls"), "U12 Girls");
  assert.equal(suggestDivision(split, 12, "Boys"), "U15 Boys");
  assert.equal(suggestDivision(split, 19, "Girls"), "U20 Girls");
});
test("suggests by age alone when divisions don't split boys and girls", () => {
  assert.equal(suggestDivision(ageOnly, 14, "Girls"), "U15");
  assert.equal(suggestDivision(ageOnly, 17, "Boys"), "U18");
});
test("single open division", () => {
  assert.equal(suggestDivision(["Open"], 15, "Boys"), "Open");
});

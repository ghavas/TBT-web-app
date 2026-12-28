import { test } from "node:test";
import assert from "node:assert/strict";
import { phoneOk, readBowlerForm } from "../lib/bowler.ts";
import { bowlsIn, genderLabel } from "../lib/format.ts";
const read = (o, saved = "") => { const fd = new FormData(); for (const [k, v] of Object.entries({ first_name: "Pat", last_name: "Reed", category: "Boys", average: "180", ...o })) fd.set(k, v); return readBowlerForm(fd, saved, 2026); };

test("an adult needs no birthday or USBC ID", () => {
  const { bowler: b } = read({ bowler_type: "adult", adult_confirm: "on" });
  assert.equal(b.date_of_birth, ""); assert.equal(b.usbc_id, null); assert.equal(b.is_senior, 0);
  assert.equal(bowlsIn(b.date_of_birth, 2026, b.is_senior).label, "Adult"); assert.equal(genderLabel(b), "Male");
  assert.equal(bowlsIn("", 2026, read({ bowler_type: "adult", adult_confirm: "on", is_senior: "on" }).bowler.is_senior).label, "Adult*");
});
test("a birthday sent with an adult is not kept", () => assert.equal(read({ bowler_type: "adult", adult_confirm: "on", date_of_birth: "1980-01-01" }).bowler.date_of_birth, ""));
test("an adult must be confirmed", () => assert.match(read({ bowler_type: "adult" }).error, /over 18 on Aug 1, 2026/));
test("a youth bowler needs a birthday and a USBC ID", () => {
  assert.match(read({ bowler_type: "youth", usbc_id: "1234-567" }).error, /date of birth/);
  assert.match(read({ bowler_type: "youth", date_of_birth: "2012-03-01" }).error, /USBC ID/);
  const { bowler: b } = read({ bowler_type: "youth", date_of_birth: "2012-03-01", usbc_id: "1234-567" });
  assert.equal(b.date_of_birth, "2012-03-01"); assert.equal(genderLabel(b), "Boys");
});
test("a youth entry with an adult's birthday is saved as an adult", () => {
  const r = read({ bowler_type: "youth", date_of_birth: "1970-03-01" });
  assert.ok(r.madeAdult); assert.equal(r.bowler.date_of_birth, ""); assert.equal(r.bowler.is_senior, 1);
});
test("a saved youth bowler can't be switched to adult to skip the waivers", () => assert.match(read({ bowler_type: "adult", adult_confirm: "on" }, "2012-03-01").error, /youth bowler/));
test("type and phone are checked", () => {
  assert.match(read({}).error, /Youth or Adult/);
  assert.ok(phoneOk("(973) 555-0142")); assert.ok(phoneOk("+1 973 555 0142")); assert.ok(!phoneOk("")); assert.ok(!phoneOk("555-0142"));
});

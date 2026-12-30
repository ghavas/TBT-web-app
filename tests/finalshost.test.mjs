import { test } from "node:test";
import assert from "node:assert/strict";
import { finalsRoute, isFinalsHost, streamable, todayInNewYork } from "../lib/finalshost.ts";

test("knows the finals address", () => {
  assert.ok(isFinalsHost("finals.truebowlingtournaments.com"));
  assert.ok(isFinalsHost("Finals.localhost:3000"));
  for (const h of ["www.truebowlingtournaments.com", "livescoring.truebowlingtournaments.com", "", null]) assert.ok(!isFinalsHost(h));
});
test("only the streams page is on the finals address", () => {
  assert.deepEqual(finalsRoute("/"), { serve: "/finals" });
  assert.deepEqual(finalsRoute("/finals"), { redirect: "/" });
  assert.deepEqual(finalsRoute("/af-sr-memorial"), { serve: "/finals/af-sr-memorial" });
  assert.deepEqual(finalsRoute("/admin"), { main: "/admin" });
});
test("streams drop off when the event is over", () => {
  const e = (start_date, end_date = null, status = "open") => ({ start_date, end_date, status });
  const shown = (t) => streamable([t], "2027-01-01").length === 1;
  assert.ok(shown(e("2027-01-01")));
  assert.ok(shown(e("2026-12-31"))); // ran past midnight
  assert.ok(shown(e("2026-12-20", "2027-01-02", "closed")));
  assert.ok(shown(e("2027-02-01")));
  assert.ok(!shown(e("2026-12-30")));
  assert.ok(!shown(e("2027-01-01", null, "completed")));
  assert.ok(!shown(e("2027-01-01", null, "draft")));
});
test("the day follows New York time", () => assert.equal(todayInNewYork(new Date("2027-01-02T03:00:00Z")), "2027-01-01"));

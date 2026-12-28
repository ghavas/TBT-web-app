import test from "node:test";
import assert from "node:assert/strict";
import { byTeam, entryPots, feeShares, parsePots, potTotal, teamLines } from "../lib/doubles.ts";

test("side pots are read one per line, and a bad line is reported", () => {
  assert.deepEqual(parsePots("High game: $10\nHigh series, 12.50\n\nEliminator $5"), { pots: [{ name: "High game", cents: 1000 }, { name: "High series", cents: 1250 }, { name: "Eliminator", cents: 500 }], bad: null });
  assert.equal(parsePots("High game").bad, "High game");
  assert.equal(parsePots("Game 1").bad, "Game 1");
  assert.equal(parsePots("A: 5\na: 6").bad, "a: 6");
  assert.equal(parsePots("Free: 0").bad, "Free: 0");
  assert.deepEqual(parsePots(null), { pots: [], bad: null });
});

test("the two halves always add up to the team fee", () => {
  for (const fee of [0, 1, 9999, 10000]) { const s = feeShares(fee); assert.equal(s.adult + s.junior, fee); }
});

test("saved side pots survive bad data", () => {
  assert.equal(potTotal(entryPots('[{"name":"A","cents":1000},{"name":"B"}]')), 1000);
  assert.deepEqual(entryPots("oops"), []);
});

const m = (entryId, name, team, junior, games) => ({ entryId, name, team, junior, games, division: "Open", squad: null, lane: null });
test("team pins are added together, adult first, with games not bowled left blank", () => {
  const [t] = teamLines([m(1, "Kid", "x", true, [150, null, null]), m(2, "Dad", "x", false, [200, 180, null])]);
  assert.equal(t.name, "Dad & Kid");
  assert.deepEqual(t.games, [350, 180, null]);
  assert.equal(t.total, 530);
  assert.equal(t.gamesBowled, 2);
  assert.equal(teamLines([m(3, "Solo", null, false, [1])]).length, 0);
});

test("partners stay together, adult first", () => {
  const r = (l, team_ref, y) => ({ bowler_first: "", bowler_last: l, team_ref, date_of_birth: y ? "2012-01-01" : "" });
  const out = byTeam([r("Adams", "b", true), r("Young", "a", true), r("Zed", "b", false), r("Cole", "a", false)], (x) => !!x.date_of_birth);
  assert.deepEqual(out.map((x) => x.bowler_last), ["Cole", "Young", "Zed", "Adams"]);
});

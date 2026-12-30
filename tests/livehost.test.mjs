import { test } from "node:test";
import assert from "node:assert/strict";
import { isLiveHost, liveHref, liveRoute } from "../lib/livehost.ts";

test("knows the live scoring address", () => {
  assert.ok(isLiveHost("livescoring.truebowlingtournaments.com"));
  assert.ok(isLiveHost("livescoring.localhost:3000"));
  for (const h of ["www.truebowlingtournaments.com", "truebowlingtournaments.com", "", null]) assert.ok(!isLiveHost(h));
});
test("live links move only when the address is set, and never for test events", () => {
  delete process.env.LIVE_SCORING_URL;
  assert.equal(liveHref({ slug: "spring" }), "/tournaments/spring/live");
  process.env.LIVE_SCORING_URL = "https://livescoring.example.com/";
  assert.equal(liveHref({ slug: "spring", is_test: 0 }), "https://livescoring.example.com/spring");
  assert.equal(liveHref({ slug: "spring", is_test: 1 }), "/tournaments/spring/live");
  delete process.env.LIVE_SCORING_URL;
});
test("pages on the live scoring address", () => {
  assert.deepEqual(liveRoute("/"), { serve: "/live" });
  assert.deepEqual(liveRoute("/spring"), { serve: "/tournaments/spring/live" });
  assert.deepEqual(liveRoute("/af-sr-memorial"), { serve: "/live/af-sr-memorial" });
  assert.deepEqual(liveRoute("/tournaments/spring/live"), { redirect: "/spring" });
  assert.equal(liveRoute("/api/tournaments/spring/live"), null);
  assert.deepEqual(liveRoute("/admin/tournaments/1"), { main: "/admin/tournaments/1" });
});

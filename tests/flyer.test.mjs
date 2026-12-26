import { test } from "node:test";
import assert from "node:assert/strict";
import { flyerType, flyerUrl } from "../lib/flyer.ts";

const bytes = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));

test("accepts JPG, PNG and WebP by their contents", () => {
  assert.equal(flyerType(bytes("\xff\xd8\xff\xe0rest")), "image/jpeg");
  assert.equal(flyerType(bytes("\x89PNG\r\n\x1a\nrest")), "image/png");
  assert.equal(flyerType(bytes("RIFF1234WEBPVP8 ")), "image/webp");
});
test("turns away anything else", () => {
  for (const s of ["", "%PDF-1.7", "<svg onload=alert(1)>", "<html>", "GIF89a", "RIFF1234WAVE"]) assert.equal(flyerType(bytes(s)), null);
});
test("the flyer address changes with each version", () => {
  assert.equal(flyerUrl({ slug: "spring", flyer_version: null }), null);
  assert.equal(flyerUrl({ slug: "spring", flyer_version: "ab1" }), "/api/tournaments/spring/flyer?v=ab1");
});

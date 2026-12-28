import { test } from "node:test";
import assert from "node:assert/strict";
import { fullVideoLink, parseVideo } from "../lib/video.ts";
const p = (u) => parseVideo(u);

test("Facebook videos play on the page", () => {
  for (const u of ["https://www.facebook.com/tbt/videos/1234567890/", "facebook.com/tbt/videos/great-day/1234567890", "https://m.facebook.com/watch/live/?ref=x&v=1234567890", "https://www.facebook.com/watch?v=1234567890", "https://www.facebook.com/reel/1234567890"]) {
    const v = p(u); assert.equal(v.site, "Facebook"); assert.match(v.player, /^https:\/\/www\.facebook\.com\/plugins\/video\.php\?href=https%3A%2F%2Fwww\.facebook\.com/, u);
    assert.deepEqual(p(v.link), v); // what's saved reads back the same
  }
});
test("a pasted embed code works", () => {
  assert.equal(p('<iframe src="https://www.facebook.com/plugins/video.php?height=314&amp;href=https%3A%2F%2Fwww.facebook.com%2Ftbt%2Fvideos%2F1234567890%2F&amp;width=560" width="560"></iframe>').link, "https://www.facebook.com/tbt/videos/1234567890/");
});
test("share links are kept as a button, or followed to the video", async () => {
  const s = p("https://www.facebook.com/share/v/1AbCdEf/"); assert.equal(s.player, null);
  const go = (loc) => async () => new Response(null, { status: 302, headers: loc ? { location: loc } : {} });
  assert.ok((await fullVideoLink(s, go("https://www.facebook.com/tbt/videos/1234567890/"))).player);
  assert.equal(await fullVideoLink(s, go("https://evil.example/tbt/videos/1234567890/")), s);
  assert.equal(await fullVideoLink(s, go("https://www.facebook.com/login/?next=x")), s);
  assert.equal(await fullVideoLink(s, async () => { throw new Error("offline"); }), s);
});
test("YouTube works too", () => {
  for (const u of ["https://youtu.be/abcdefghijk", "https://www.youtube.com/watch?v=abcdefghijk&t=3", "https://youtube.com/live/abcdefghijk?feature=share"]) assert.equal(p(u).player, "https://www.youtube-nocookie.com/embed/abcdefghijk");
});
test("anything else is turned away", () => {
  for (const u of ["", null, "hello", "javascript:alert(1)", "https://evilfacebook.com/x/videos/1234567890", "https://facebook.com.evil.io/a/videos/1234567890", "https://facebook.com@evil.io/videos/1234567890", "https://www.facebook.com/", "data:text/html,x"]) assert.equal(p(u), null, String(u));
});

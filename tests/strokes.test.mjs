import { test } from "node:test";
import assert from "node:assert/strict";
import { parseStrokes } from "../lib/strokes.ts";
const line = Array.from({ length: 12 }, (_, i) => [i * 10, 40 + (i % 3) * 8]);
test("a drawn signature is accepted", () => assert.deepEqual(parseStrokes(JSON.stringify([line])), [line]));
test("blank, dots and junk are not", () => {
  for (const s of ["", "[]", "[[]]", "[[[5,5]]]", "nope", "{}", '[[["a",1]]]', "[[[1,2,3]]]", "[[[-1,2],[900000,2]]]", JSON.stringify([Array(20).fill([5, 5])])]) assert.equal(parseStrokes(s), null, s.slice(0, 20));
});

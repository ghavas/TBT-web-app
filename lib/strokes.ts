// Phone signing of USBC's Consent Form. Signatures are drawn lines: strokes of [x, y] points, not pictures.
export type Strokes = [number, number][][];

export function parseStrokes(raw: string): Strokes | null {
  if (!raw || raw.length > 200_000) return null;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(v) || v.length === 0 || v.length > 200) return null;
  const out: Strokes = [];
  let points = 0, length = 0;
  for (const s of v) {
    if (!Array.isArray(s)) return null;
    const stroke: [number, number][] = [];
    for (const p of s) {
      if (!Array.isArray(p) || p.length !== 2) return null;
      const x = p[0], y = p[1];
      if (typeof x !== "number" || typeof y !== "number" || !(x >= 0 && x <= 5000) || !(y >= 0 && y <= 5000)) return null;
      const last = stroke.at(-1);
      if (last) length += Math.hypot(x - last[0], y - last[1]);
      stroke.push([x, y]);
      if (++points > 10_000) return null;
    }
    if (stroke.length) out.push(stroke);
  }
  return points >= 6 && length >= 60 ? out : null; // a tap or a dot isn't a signature
}

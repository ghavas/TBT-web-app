// Flyer images for tournaments. The browser shrinks photos before upload (components/FlyerField.tsx),
// and the server checks the file again here before saving it.
export const FLYER_MAX_BYTES = 3 * 1024 * 1024;

// Goes by the file's first bytes, not the name or type the browser claims.
export function flyerType(b: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  const at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && at(1, "PNG\r\n\x1a\n")) return "image/png";
  if (at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  return null;
}

export function flyerUrl(t: { slug: string; flyer_version: string | null }) {
  return t.flyer_version ? `/api/tournaments/${t.slug}/flyer?v=${encodeURIComponent(t.flyer_version)}` : null;
}

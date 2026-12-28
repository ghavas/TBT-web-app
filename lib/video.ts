// Live video links for tournaments: Facebook (usual) or YouTube.
// `link` opens the video on its own site; `player` is the address of the player shown on our page.
export type LiveVideo = { site: "Facebook" | "YouTube"; link: string; player: string | null };

const isFacebook = (h: string) => h === "facebook.com" || h.endsWith(".facebook.com") || h === "fb.watch" || h.endsWith(".fb.watch");

export function parseVideo(raw: string | null | undefined): LiveVideo | null {
  let text = (raw ?? "").trim();
  const src = /<iframe[^>]*\ssrc=["']([^"']+)["']/i.exec(text); // a pasted "Embed" code
  if (src) text = src[1].replace(/&amp;/g, "&");
  if (!/^[a-z]+:/i.test(text)) text = `https://${text}`;
  let u: URL;
  try { u = new URL(text); } catch { return null; }
  if ((u.protocol !== "https:" && u.protocol !== "http:") || u.username || u.port) return null;
  const host = u.hostname.toLowerCase();

  if (isFacebook(host)) {
    if (u.pathname.startsWith("/plugins/")) return parseVideo(u.searchParams.get("href"));
    const v = u.searchParams.get("v");
    const id = /^\d{5,}$/.test(v ?? "") ? v : /\/(?:videos|reel)\/(?:[^/]+\/)*(\d{5,})/.exec(u.pathname)?.[1];
    if (id) {
      // Keep a full /name/videos/123 address as is; Facebook's other forms all have this one in common.
      const link = /^\/[^/]+\/videos\//.test(u.pathname) ? `https://www.facebook.com${u.pathname}` : `https://www.facebook.com/video.php?v=${id}`;
      return { site: "Facebook", link, player: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(link)}&show_text=false` };
    }
    if (u.pathname === "/") return null;
    return { site: "Facebook", link: `https://${host}${u.pathname}${u.search}`, player: null };
  }

  if (host === "youtu.be" || host === "youtube.com" || host.endsWith(".youtube.com") || host === "www.youtube-nocookie.com") {
    const id = host === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v") ?? /^\/(?:live|embed|shorts)\/([^/]+)/.exec(u.pathname)?.[1];
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return { site: "YouTube", link: `https://www.youtube.com/watch?v=${id}`, player: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  return null;
}

// Facebook's Share button gives short links that its player can't use. This follows one to the full address,
// staying on Facebook the whole way. If Facebook doesn't say, the short link is kept.
export async function fullVideoLink(v: LiveVideo, get: typeof fetch = fetch): Promise<LiveVideo> {
  let at = v;
  for (let hop = 0; hop < 4 && at.site === "Facebook" && !at.player; hop++) {
    try {
      const r = await get(at.link, { redirect: "manual", signal: AbortSignal.timeout(4000) });
      const to = r.headers.get("location");
      const next = to ? parseVideo(new URL(to, at.link).href) : null;
      if (!next || next.site !== "Facebook") break;
      at = next;
    } catch { break; }
  }
  return at.player ? at : v;
}

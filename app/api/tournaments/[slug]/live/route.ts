import { tournamentBySlug } from "@/lib/data";
import { standingsFor } from "@/lib/standings";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const t = await tournamentBySlug(slug);
  if (!t || t.status === "draft" || !t.live_scoring) return Response.json({ error: "Not found" }, { status: 404 });
  const headers: Record<string, string> = { "Cache-Control": "no-store" };
  // On Netlify, phones asking within the same 10 seconds share one answer instead of each reading the database.
  // Test events are for admins only, so their scores are never shared this way.
  if (!t.is_test) headers["Netlify-CDN-Cache-Control"] = "public, durable, s-maxage=10";
  return Response.json(await standingsFor(t), { headers });
}

import { tournamentBySlug } from "@/lib/data";
import { standingsFor } from "@/lib/standings";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const t = await tournamentBySlug(slug);
  if (!t || t.status === "draft" || !t.live_scoring) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(await standingsFor(t), { headers: { "Cache-Control": "no-store" } });
}

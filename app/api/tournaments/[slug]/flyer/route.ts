import { currentUser, isAdmin } from "@/lib/auth";
import { tournamentBySlug } from "@/lib/data";
import { get } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const t = await tournamentBySlug(slug);
  const draft = t?.status === "draft";
  if (!t || (draft && !isAdmin(await currentUser()))) return new Response("Not found", { status: 404 });
  const f = await get<{ content_type: string; data: ArrayBuffer }>(
    "SELECT content_type, data FROM flyers WHERE tournament_id = ?",
    [t.id],
  );
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(f.data, {
    headers: {
      "Content-Type": f.content_type,
      "X-Content-Type-Options": "nosniff",
      // The address changes whenever the flyer does, so browsers can keep a copy for a day.
      "Cache-Control": draft || t.is_test ? "private, no-store" : "public, max-age=86400",
    },
  });
}

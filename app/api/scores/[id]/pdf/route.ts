import { currentUser, isScorekeeper } from "@/lib/auth";
import { tournamentById } from "@/lib/data";
import { scoresPdf } from "@/lib/scorepdf";
import { standingsFor } from "@/lib/standings";

export const dynamic = "force-dynamic";

// Printable score sheet for scorekeepers and directors: full names, squads, lanes, every game, totals and averages.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!isScorekeeper(user)) return new Response("Not allowed", { status: 403 });
  const { id } = await ctx.params;
  const t = await tournamentById(Number(id));
  if (!t) return new Response("Not found", { status: 404 });
  const s = await standingsFor(t, { fullNames: true });
  const g = Number(new URL(req.url).searchParams.get("game"));
  const game = Number.isInteger(g) && g >= 1 && g <= t.games ? g : undefined;
  const bytes = await scoresPdf(t, s, { game });
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${t.slug}-scores${game ? `-game-${game}` : ""}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

import { currentUser, isAdmin, isScorekeeper } from "@/lib/auth";
import { get, run } from "@/lib/db";

type Body = { entryId?: number; game?: number; total?: number | null };

// Saves (or clears) one final game score.
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return Response.json({ error: "Bad origin" }, { status: 403 });
  const user = await currentUser();
  if (!isScorekeeper(user)) return Response.json({ error: "Not allowed" }, { status: 403 });

  const body = (await req.json().catch(() => ({}))) as Body;
  const entry = await get<{ id: number; status: string; games: number; is_test: number }>(
    "SELECT e.id, e.status, t.games, t.is_test FROM entries e JOIN tournaments t ON t.id = e.tournament_id WHERE e.id = ?",
    [Number(body.entryId)],
  );
  if (entry?.is_test && !isAdmin(user)) return Response.json({ error: "Not allowed" }, { status: 403 });
  if (!entry || entry.status !== "paid") return Response.json({ error: "Only paid entries can be scored." }, { status: 400 });
  const game = Number(body.game);
  if (!Number.isInteger(game) || game < 1 || game > entry.games) return Response.json({ error: "Bad game number." }, { status: 400 });

  if (body.total === null || body.total === undefined) {
    await run("DELETE FROM games WHERE entry_id = ? AND game_number = ?", [entry.id, game]);
    return Response.json({ ok: true, score: null });
  }
  const total = Number(body.total);
  if (!Number.isInteger(total) || total < 0 || total > 300) return Response.json({ error: "A game score is 0 to 300." }, { status: 400 });
  await run(
    `INSERT INTO games (entry_id, game_number, rolls, score, complete, updated_at) VALUES (?, ?, NULL, ?, 1, datetime('now'))
     ON CONFLICT(entry_id, game_number) DO UPDATE SET rolls = NULL, score = excluded.score, complete = 1, updated_at = excluded.updated_at`,
    [entry.id, game, total],
  );
  return Response.json({ ok: true, score: total });
}

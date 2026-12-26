import Link from "next/link";
import { notFound } from "next/navigation";
import ScoringConsole, { type ConsoleEntry } from "@/components/ScoringConsole";
import { all } from "@/lib/db";
import { tournamentById } from "@/lib/data";
import { divisionsOf } from "@/lib/format";


type Raw = {
  id: number; division: string; squad: string | null; lane: string | null; first_name: string; last_name: string;
  game_number: number | null; score: number | null;
};

export async function ScoringScreen({ id, backHref, backLabel }: { id: string; backHref: string; backLabel: string }) {
  const t = await tournamentById(Number(id));
  if (!t) notFound();
  const raw = await all<Raw>(
    `SELECT e.id, e.division, e.squad, e.lane, b.first_name, b.last_name, g.game_number, g.score
     FROM entries e JOIN bowlers b ON b.id = e.bowler_id LEFT JOIN games g ON g.entry_id = e.id
     WHERE e.tournament_id = ? AND e.status = 'paid' ORDER BY e.id`,
    [t.id],
  );
  const map = new Map<number, ConsoleEntry>();
  for (const r of raw) {
    if (!map.has(r.id)) map.set(r.id, { id: r.id, name: `${r.first_name} ${r.last_name}`, division: r.division, squad: r.squad, lane: r.lane, games: {} });
    if (r.game_number && r.game_number <= t.games) map.get(r.id)!.games[r.game_number] = r.score ?? 0;
  }
  return (
    <>
      <p className="meta"><Link href={backHref}>← {backLabel}</Link></p>
      <h1>Live scoring: {t.name}</h1>
      {!t.live_scoring && <div className="alert info">The public live page is turned off for this tournament. Scores still save.</div>}
      <ScoringConsole entries={[...map.values()]} games={t.games} slug={t.slug} divisions={divisionsOf(t)} />
    </>
  );
}

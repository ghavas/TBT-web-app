import TestBanner from "@/components/TestBanner";
import Link from "next/link";
import { notFound } from "next/navigation";
import ScoringConsole, { type ConsoleEntry } from "@/components/ScoringConsole";
import { all } from "@/lib/db";
import { tournamentById } from "@/lib/data";
import { divisionsOf } from "@/lib/format";
import { liveHref } from "@/lib/livehost";


type Raw = {
  partner: string | null;
  id: number; division: string; squad: string | null; lane: string | null; first_name: string; last_name: string;
  game_number: number | null; score: number | null;
};

export async function ScoringScreen({ id, backHref, backLabel }: { id: string; backHref: string; backLabel: string }) {
  const t = await tournamentById(Number(id));
  if (!t) notFound();
  const raw = await all<Raw>(
    `SELECT e.id, e.division, e.squad, e.lane, b.first_name, b.last_name, g.game_number, g.score,
            (SELECT pb.first_name || ' ' || pb.last_name FROM entries pe JOIN bowlers pb ON pb.id = pe.bowler_id WHERE pe.team_ref = e.team_ref AND pe.id != e.id) AS partner
     FROM entries e JOIN bowlers b ON b.id = e.bowler_id LEFT JOIN games g ON g.entry_id = e.id
     WHERE e.tournament_id = ? AND e.status = 'paid' ORDER BY e.id`,
    [t.id],
  );
  const map = new Map<number, ConsoleEntry>();
  for (const r of raw) {
    if (!map.has(r.id)) map.set(r.id, { id: r.id, name: `${r.first_name} ${r.last_name}${r.partner ? ` (with ${r.partner})` : ""}`, division: r.division, squad: r.squad, lane: r.lane, games: {} });
    if (r.game_number && r.game_number <= t.games) map.get(r.id)!.games[r.game_number] = r.score ?? 0;
  }
  return (
    <>
      <TestBanner on={t.is_test} />
      <p className="meta"><Link href={backHref}>← {backLabel}</Link></p>
      <h1>Live scoring: {t.name}</h1>
      <div className="card" style={{ marginBottom: "1rem" }}>
        <strong>Printable scores (PDF)</strong>
        <p className="hint" style={{ margin: ".25rem 0 .6rem" }}>Each game button shows standings through that game, with full names, squads and lanes.</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: ".5rem" }}>
          {Array.from({ length: t.games }, (_, i) => (
            <a key={i} className="btn ghost small" href={`/api/scores/${t.id}/pdf?game=${i + 1}`} target="_blank" rel="noopener">Game {i + 1}</a>
          ))}
          <a className="btn small" href={`/api/scores/${t.id}/pdf`} target="_blank" rel="noopener">All games</a>
        </div>
      </div>
      {!t.live_scoring && <div className="alert info">The public live page is turned off for this tournament. Scores still save.</div>}
      <ScoringConsole entries={[...map.values()]} games={t.games} liveHref={liveHref(t)} divisions={divisionsOf(t)} />
    </>
  );
}

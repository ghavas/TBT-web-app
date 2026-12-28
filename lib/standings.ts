import "server-only";
import { all } from "./db";
import { teamLines } from "./doubles";
import { bowlsIn, publicName, seasonStartYearFor } from "./format";
import type { Tournament } from "./types";
import { parseVideo, type LiveVideo } from "./video";

export type StandingRow = {
  entryId: number;
  name: string;
  squad: string | null;
  lane: string | null;
  games: (number | null)[];
  total: number;
  gamesBowled: number;
  average: number | null;
};

export type Standings = {
  tournament: { name: string; slug: string; games: number; status: string; format: string | null };
  video: LiveVideo | null;
  updatedAt: string;
  divisions: { name: string; rows: StandingRow[] }[];
  teams: { name: string; rows: StandingRow[] }[] | null; // doubles only: both bowlers' pins added together
};

type Raw = {
  entry_id: number; division: string; squad: string | null; lane: string | null;
  first_name: string; last_name: string;
  date_of_birth: string; team_ref: string | null;
  game_number: number | null; score: number | null;
};

export async function standingsFor(t: Tournament, opts: { fullNames?: boolean } = {}): Promise<Standings> {
  const raw = await all<Raw>(
    `SELECT e.id AS entry_id, e.division, e.squad, e.lane, b.first_name, b.last_name, b.date_of_birth, e.team_ref,
            g.game_number, g.score
     FROM entries e JOIN bowlers b ON b.id = e.bowler_id
     LEFT JOIN games g ON g.entry_id = e.id
     WHERE e.tournament_id = ? AND e.status = 'paid'
     ORDER BY e.id, g.game_number`,
    [t.id],
  );
  const season = seasonStartYearFor(t.start_date);
  const rows = new Map<number, StandingRow & { division: string; team: string | null; junior: boolean }>();
  for (const r of raw) {
    let row = rows.get(r.entry_id);
    if (!row) {
      row = {
        entryId: r.entry_id,
        division: r.division,
        team: r.team_ref,
        junior: bowlsIn(r.date_of_birth, season).label === "Youth",
        name: opts.fullNames ? `${r.first_name} ${r.last_name}` : publicName(r.first_name, r.last_name),
        squad: r.squad,
        lane: r.lane,
        games: Array(t.games).fill(null),
        total: 0,
        gamesBowled: 0,
        average: null,
      };
      rows.set(r.entry_id, row);
    }
    if (r.game_number && r.game_number <= t.games) {
      row.games[r.game_number - 1] = r.score ?? 0;
      row.total += r.score ?? 0;
      row.gamesBowled += 1;
    }
  }
  for (const row of rows.values()) row.average = row.gamesBowled ? Math.round((row.total / row.gamesBowled) * 10) / 10 : null;
  const order = t.divisions.split(",").map((s) => s.trim());
  const grouped = (list: (StandingRow & { division: string })[]) => {
    const groups = new Map<string, StandingRow[]>();
    for (const { division, ...row } of list) groups.set(division, [...(groups.get(division) ?? []), row]);
    return [...groups.entries()]
      .sort((a, b) => (order.indexOf(a[0]) + 1 || 999) - (order.indexOf(b[0]) + 1 || 999))
      .map(([name, l]) => ({ name, rows: l.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)) }));
  };
  const members = [...rows.values()];
  return {
    tournament: { name: t.name, slug: t.slug, games: t.games, status: t.status, format: t.format },
    video: parseVideo(t.video_url),
    updatedAt: new Date().toISOString(),
    // The team code stays on the server.
    divisions: grouped(members.map(({ team: _team, junior: _junior, ...row }) => row)),
    teams: t.is_doubles ? grouped(teamLines(members)) : null,
  };
}

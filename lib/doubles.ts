// Adult/junior doubles: one adult and one junior enter as a pair for one team fee.
// Doubles prizes are never cash (USBC Rule 400). Side pots are singles, so adults win cash and youth win SMART scholarship.

export type Pot = { name: string; cents: number };

// One side pot per line, such as "High game: $10".
export function parsePots(text: string | null | undefined): { pots: Pot[]; bad: string | null } {
  const pots: Pot[] = [];
  for (const raw of (text ?? "").split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^(.+?)\s*(?:[:,]\s*\$?|\s\$)\s*(\d{1,4}(?:\.\d{1,2})?)$/.exec(line);
    const cents = m ? Math.round(Number(m[2]) * 100) : 0;
    if (!m || !cents || pots.some((p) => p.name.toLowerCase() === m[1].toLowerCase())) return { pots, bad: line };
    pots.push({ name: m[1], cents });
  }
  return { pots, bad: null };
}

// The side pots saved on an entry, with the prices they had at sign-up.
export function entryPots(json: string | null | undefined): Pot[] {
  if (!json) return [];
  try {
    const list = JSON.parse(json);
    return Array.isArray(list) ? list.filter((p) => typeof p?.name === "string" && Number.isInteger(p?.cents)) : [];
  } catch {
    return [];
  }
}

export const potTotal = (pots: Pot[]) => pots.reduce((s, p) => s + p.cents, 0);

// The team fee is kept as half on each bowler's entry, so the two always add up to it.
export function feeShares(teamFeeCents: number) {
  const junior = Math.floor(teamFeeCents / 2);
  return { adult: teamFeeCents - junior, junior };
}

type Line = { entryId: number; name: string; squad: string | null; lane: string | null; games: (number | null)[] };
export type Member = Line & { division: string; team: string | null; junior: boolean };

// Team scores: both bowlers' pins added together, game by game, adult named first.
export function teamLines(members: Member[]) {
  const teams = new Map<string, Member[]>();
  for (const m of members) if (m.team) teams.set(m.team, [...(teams.get(m.team) ?? []), m]);
  return [...teams.values()].map((pair) => {
    pair.sort((a, b) => Number(a.junior) - Number(b.junior) || a.entryId - b.entryId);
    const games = pair[0].games.map((_, i) => {
      const bowled = pair.map((p) => p.games[i]).filter((g) => g !== null) as number[];
      return bowled.length ? bowled.reduce((a, b) => a + b, 0) : null;
    });
    const total = games.reduce<number>((s, g) => s + (g ?? 0), 0);
    const gamesBowled = games.filter((g) => g !== null).length;
    return {
      entryId: pair[0].entryId, division: pair[0].division, name: pair.map((p) => p.name).join(" & "),
      squad: pair[0].squad, lane: pair[0].lane, games, total, gamesBowled,
      average: gamesBowled ? Math.round((total / gamesBowled) * 10) / 10 : null,
    };
  });
}

// Keeps partners next to each other, adult first, with teams in order of the adult's last name.
export function byTeam<T extends { team_ref: string | null; date_of_birth: string; bowler_last: string; bowler_first: string }>(rows: T[], isJunior: (r: T) => boolean): T[] {
  const key = (r: T) => `${r.bowler_last} ${r.bowler_first}`.toLowerCase();
  const lead = new Map<string, string>();
  for (const r of rows) if (r.team_ref && (!isJunior(r) || !lead.has(r.team_ref))) lead.set(r.team_ref, key(r));
  const teamKey = (r: T) => (r.team_ref ? `${lead.get(r.team_ref)} ${r.team_ref}` : key(r));
  return [...rows].sort((a, b) => teamKey(a).localeCompare(teamKey(b)) || Number(isJunior(a)) - Number(isJunior(b)));
}

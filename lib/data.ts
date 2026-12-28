import "server-only";
import { currentUser, isAdmin } from "./auth";
import { all, get, run } from "./db";
import type { Bowler, Entry, Tournament } from "./types";
import { manualHoldDays } from "./manualpay";

// Test events exist for admins only: to anyone else, scorekeepers included, it's as if they aren't there.
async function hideTests<T extends { is_test: number }>(list: T[]): Promise<T[]> {
  if (!list.some((t) => t.is_test) || isAdmin(await currentUser())) return list;
  return list.filter((t) => !t.is_test);
}

export async function listTournaments(opts: { includeDrafts?: boolean; kind?: "youth" | "adult" } = {}) {
  const where: string[] = [];
  const args: string[] = [];
  if (!opts.includeDrafts) where.push("status != 'draft'");
  if (opts.kind) { where.push("kind = ?"); args.push(opts.kind); }
  return hideTests(await all<Tournament>(
    `SELECT * FROM tournaments ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY start_date ASC`,
    args,
  ));
}

export async function tournamentBySlug(slug: string) {
  return (await hideTests(await all<Tournament>("SELECT * FROM tournaments WHERE slug = ?", [slug])))[0];
}

export async function tournamentById(id: number) {
  return (await hideTests(await all<Tournament>("SELECT * FROM tournaments WHERE id = ?", [id])))[0];
}

// Spots taken, counting a doubles team as one: paid entries, unpaid card entries started in the last hour (someone is at checkout),
// and Venmo, Cash App or Zelle entries waiting to be confirmed (held for a few days).
export async function spotsTaken(tournamentId: number) {
  const r = await get<{ n: number }>(
    `SELECT COUNT(DISTINCT COALESCE(team_ref, id)) AS n FROM entries WHERE tournament_id = ? AND (status = 'paid'
       OR (status = 'pending' AND created_at > datetime('now', '-60 minutes'))
       OR (status = 'pending' AND payment_method IN ('venmo','cashapp','zelle')
           AND created_at > datetime('now', ?)))`,
    [tournamentId, `-${manualHoldDays()} days`],
  );
  return r?.n ?? 0;
}

export function registrationOpen(t: Tournament, now = new Date()) {
  if (t.status !== "open") return false;
  if (t.registration_closes && new Date(t.registration_closes) < now) return false;
  return true;
}

export async function bowlersFor(userId: number) {
  return all<Bowler>("SELECT * FROM bowlers WHERE user_id = ? ORDER BY first_name", [userId]);
}

export type EntryRow = Entry & {
  bowler_first: string;
  bowler_last: string;
  date_of_birth: string;
  is_senior: number;
  category: string;
  usbc_id: string | null;
  average: number | null;
  graduation_year: number | null;
  is_family: number;
  account_email: string;
  account_first: string;
  account_last: string;
  account_phone: string | null;
  tournament_name: string;
  tournament_slug: string;
  start_date: string;
  tournament_kind: "youth" | "adult";
  is_test: number;
  is_doubles: number;
  partner_first: string | null;
  partner_last: string | null;
  consent_signed_at: string | null;
  consent_method: "screen" | "paper" | null;
};

const ENTRY_SELECT = `
  SELECT e.*, b.first_name AS bowler_first, b.last_name AS bowler_last, b.date_of_birth, b.category,
         b.usbc_id, b.average, b.graduation_year, b.is_family, b.is_senior,
         u.email AS account_email, u.first_name AS account_first, u.last_name AS account_last, u.phone AS account_phone,
         t.name AS tournament_name, t.slug AS tournament_slug, t.start_date, t.kind AS tournament_kind, t.is_test, t.is_doubles,
         pb.first_name AS partner_first, pb.last_name AS partner_last,
         c.signed_at AS consent_signed_at, c.method AS consent_method
  FROM entries e
  JOIN bowlers b ON b.id = e.bowler_id
  JOIN users u ON u.id = e.user_id
  JOIN tournaments t ON t.id = e.tournament_id
  LEFT JOIN entries pe ON pe.team_ref = e.team_ref AND pe.id != e.id
  LEFT JOIN bowlers pb ON pb.id = pe.bowler_id
  LEFT JOIN consent_forms c ON c.entry_id = e.id`;

export async function entriesForUser(userId: number) {
  return all<EntryRow>(`${ENTRY_SELECT} WHERE e.user_id = ? ORDER BY t.start_date DESC, b.first_name`, [userId]);
}

export async function entriesForTournament(tournamentId: number, status?: string, q?: string) {
  const args: (string | number)[] = [tournamentId];
  let where = "WHERE e.tournament_id = ?";
  if (status === "manual") {
    where += " AND e.status = 'pending' AND e.payment_method IN ('venmo','cashapp','zelle')";
  } else if (status && status !== "all") {
    where += " AND e.status = ?";
    args.push(status);
  }
  if (q) {
    where += ` AND (e.payment_ref LIKE ? OR b.first_name || ' ' || b.last_name LIKE ? OR u.email LIKE ?
                 OR u.first_name || ' ' || u.last_name LIKE ?)`;
    const like = `%${q}%`;
    args.push(like, like, like, like);
  }
  return all<EntryRow>(`${ENTRY_SELECT} ${where} ORDER BY e.division, b.last_name, b.first_name`, args);
}

export async function entriesById(ids: number[]) {
  if (!ids.length) return [];
  return all<EntryRow>(`${ENTRY_SELECT} WHERE e.id IN (${ids.map(() => "?").join(",")})`, ids);
}

export async function markEntriesPaid(
  ids: number[],
  method: string,
  extra: { sessionId?: string; paymentIntent?: string | null } = {},
) {
  for (const id of ids) {
    await run(
      `UPDATE entries SET status = 'paid', payment_method = ?, paid_at = COALESCE(paid_at, datetime('now')),
         stripe_session_id = COALESCE(?, stripe_session_id),
         stripe_payment_intent = COALESCE(?, stripe_payment_intent)
       WHERE id = ? AND status IN ('pending', 'cancelled')`,
      [method, extra.sessionId ?? null, extra.paymentIntent ?? null, id],
    );
  }
}

// Counts a doubles team as one entry.
export async function tournamentStats(tournamentId: number) {
  const r = await get<{ paid: number; pending: number; cancelled: number; revenue: number; manual: number }>(
    `SELECT
       COUNT(DISTINCT CASE WHEN status = 'paid' THEN COALESCE(team_ref, id) END) AS paid,
       COUNT(DISTINCT CASE WHEN status = 'pending' AND payment_method IN ('venmo','cashapp','zelle') THEN COALESCE(team_ref, id) END) AS manual,
       COUNT(DISTINCT CASE WHEN status = 'pending' THEN COALESCE(team_ref, id) END) AS pending,
       COUNT(DISTINCT CASE WHEN status IN ('cancelled','refunded') THEN COALESCE(team_ref, id) END) AS cancelled,
       SUM(CASE WHEN status = 'paid' THEN amount_cents ELSE 0 END) AS revenue
     FROM entries WHERE tournament_id = ?`,
    [tournamentId],
  );
  return { paid: r?.paid ?? 0, pending: r?.pending ?? 0, cancelled: r?.cancelled ?? 0, revenue: r?.revenue ?? 0, manual: r?.manual ?? 0 };
}

// Tournament stats for a bowler: every game scored in paid entries at your tournaments.
export type BowlerStats = {
  bowler_id: number;
  tournaments: number;
  games: number;
  pins: number;
  high_game: number | null;
  average: number | null;
  last_date: string | null;
};

export async function statsForBowlers(bowlerIds: number[]): Promise<Map<number, BowlerStats>> {
  const out = new Map<number, BowlerStats>();
  if (!bowlerIds.length) return out;
  const rows = await all<{ bowler_id: number; tournaments: number; games: number; pins: number; high_game: number | null; last_date: string | null }>(
    `SELECT e.bowler_id, COUNT(DISTINCT e.tournament_id) AS tournaments, COUNT(g.id) AS games,
            COALESCE(SUM(g.score), 0) AS pins, MAX(g.score) AS high_game, MAX(t.start_date) AS last_date
     FROM entries e JOIN games g ON g.entry_id = e.id JOIN tournaments t ON t.id = e.tournament_id
     WHERE e.status = 'paid' AND t.is_test = 0 AND e.bowler_id IN (${bowlerIds.map(() => "?").join(",")})
     GROUP BY e.bowler_id`,
    bowlerIds,
  );
  for (const r of rows) {
    out.set(r.bowler_id, { ...r, average: r.games ? Math.round((r.pins / r.games) * 10) / 10 : null });
  }
  return out;
}

export type TournamentLine = { bowler_id: number; name: string; slug: string; start_date: string; games: number; pins: number; high_game: number };

export async function tournamentLinesForBowlers(bowlerIds: number[]) {
  if (!bowlerIds.length) return [];
  return all<TournamentLine>(
    `SELECT e.bowler_id, t.name, t.slug, t.start_date, COUNT(g.id) AS games, SUM(g.score) AS pins, MAX(g.score) AS high_game
     FROM entries e JOIN games g ON g.entry_id = e.id JOIN tournaments t ON t.id = e.tournament_id
     WHERE e.status = 'paid' AND t.is_test = 0 AND e.bowler_id IN (${bowlerIds.map(() => "?").join(",")})
     GROUP BY e.id ORDER BY t.start_date DESC`,
    bowlerIds,
  );
}

export type ExternalEvent = {
  id: number; name: string; state: string; city: string | null; center_name: string | null;
  start_date: string; end_date: string | null; url: string; notes: string | null;
};

export const EXTERNAL_STATES = ["PA", "NJ", "DE"] as const;

export async function listExternalEvents(opts: { upcomingOnly?: boolean } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  return all<ExternalEvent>(
    `SELECT * FROM external_events ${opts.upcomingOnly ? "WHERE COALESCE(end_date, start_date) >= ?" : ""} ORDER BY start_date ASC, name`,
    opts.upcomingOnly ? [today] : [],
  );
}

// The other half of a doubles team goes with it when an entry is paid, cancelled or refunded.
export async function teamEntries(e: Pick<Entry, "id" | "team_ref" | "tournament_id">) {
  return all<Entry>("SELECT * FROM entries WHERE id = ? OR (team_ref = ? AND tournament_id = ?) ORDER BY id", [e.id, e.team_ref, e.tournament_id]);
}

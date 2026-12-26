import "server-only";
import { all, get, run } from "./db";
import type { Bowler, Entry, Tournament } from "./types";
import { manualHoldDays } from "./manualpay";

export async function listTournaments(opts: { includeDrafts?: boolean; kind?: "youth" | "adult" } = {}) {
  const where: string[] = [];
  const args: string[] = [];
  if (!opts.includeDrafts) where.push("status != 'draft'");
  if (opts.kind) { where.push("kind = ?"); args.push(opts.kind); }
  return all<Tournament>(
    `SELECT * FROM tournaments ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY start_date ASC`,
    args,
  );
}

export async function tournamentBySlug(slug: string) {
  return get<Tournament>("SELECT * FROM tournaments WHERE slug = ?", [slug]);
}

export async function tournamentById(id: number) {
  return get<Tournament>("SELECT * FROM tournaments WHERE id = ?", [id]);
}

// Spots taken: paid entries, unpaid card entries started in the last hour (someone is at checkout),
// and Venmo, Cash App or Zelle entries waiting to be confirmed (held for a few days).
export async function spotsTaken(tournamentId: number) {
  const r = await get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM entries WHERE tournament_id = ? AND (status = 'paid'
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
  category: string;
  usbc_id: string | null;
  average: number | null;
  graduation_year: number | null;
  account_email: string;
  account_first: string;
  account_last: string;
  account_phone: string | null;
  tournament_name: string;
  tournament_slug: string;
  start_date: string;
};

const ENTRY_SELECT = `
  SELECT e.*, b.first_name AS bowler_first, b.last_name AS bowler_last, b.date_of_birth, b.category,
         b.usbc_id, b.average, b.graduation_year,
         u.email AS account_email, u.first_name AS account_first, u.last_name AS account_last, u.phone AS account_phone,
         t.name AS tournament_name, t.slug AS tournament_slug, t.start_date
  FROM entries e
  JOIN bowlers b ON b.id = e.bowler_id
  JOIN users u ON u.id = e.user_id
  JOIN tournaments t ON t.id = e.tournament_id`;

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

export async function tournamentStats(tournamentId: number) {
  const r = await get<{ paid: number; pending: number; cancelled: number; revenue: number; manual: number }>(
    `SELECT
       SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) AS paid,
       SUM(CASE WHEN status = 'pending' AND payment_method IN ('venmo','cashapp','zelle') THEN 1 ELSE 0 END) AS manual,
       SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
       SUM(CASE WHEN status IN ('cancelled','refunded') THEN 1 ELSE 0 END) AS cancelled,
       SUM(CASE WHEN status = 'paid' THEN amount_cents ELSE 0 END) AS revenue
     FROM entries WHERE tournament_id = ?`,
    [tournamentId],
  );
  return { paid: r?.paid ?? 0, pending: r?.pending ?? 0, cancelled: r?.cancelled ?? 0, revenue: r?.revenue ?? 0, manual: r?.manual ?? 0 };
}

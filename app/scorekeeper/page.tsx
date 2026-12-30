import Link from "next/link";
import { all } from "@/lib/db";
import { listTournaments } from "@/lib/data";
import { dateRange } from "@/lib/format";
import { liveHref } from "@/lib/livehost";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Scorekeeper" };
export const dynamic = "force-dynamic";

export default async function ScorekeeperHome() {
  const user = await currentUser();
  const tournaments = (await listTournaments()).filter((t) => t.status !== "draft");
  const counts = await all<{ tournament_id: number; bowlers: number; scored: number }>(
    `SELECT e.tournament_id, COUNT(DISTINCT e.id) AS bowlers, COUNT(g.id) AS scored
     FROM entries e LEFT JOIN games g ON g.entry_id = e.id WHERE e.status = 'paid' GROUP BY e.tournament_id`,
  );
  const today = new Date().toISOString().slice(0, 10);
  const soon = tournaments.filter((t) => (t.end_date ?? t.start_date) >= today);
  const past = tournaments.filter((t) => !soon.includes(t)).reverse();
  const row = (t: (typeof tournaments)[number]) => {
    const c = counts.find((x) => x.tournament_id === t.id);
    const total = (c?.bowlers ?? 0) * t.games;
    return (
      <div className="card spread" key={t.id}>
        <div>
          <h3 style={{ margin: 0 }}>{t.name} {!!t.is_test && <span className="badge test">Test</span>}</h3>
          <div className="meta">{dateRange(t.start_date, t.end_date)} · {t.center_name}</div>
          <div className="meta">{c?.bowlers ?? 0} bowlers · {c?.scored ?? 0} of {total} game scores entered</div>
        </div>
        <div className="row">
          <Link className="btn ghost small" href={liveHref(t)}>Live page</Link>
          <a className="btn ghost small" href={`/api/scores/${t.id}/pdf`} target="_blank" rel="noopener">Print PDF</a>
          <Link className="btn" href={`/scorekeeper/${t.id}`}>Enter scores</Link>
        </div>
      </div>
    );
  };
  return (
    <>
      <h1>Scorekeeper dashboard</h1>
      <p className="meta">Hi {user?.first_name}. Pick an event to enter final game scores. They show on the live page within 30 seconds.</p>
      <h2>Today and upcoming</h2>
      {soon.length ? soon.map(row) : <div className="card meta">No upcoming events.</div>}
      {past.length > 0 && (<><h2 style={{ marginTop: "1.5rem" }}>Past events</h2>{past.map(row)}</>)}
    </>
  );
}

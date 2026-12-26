import Link from "next/link";
import { spotsTaken } from "@/lib/data";
import { dateRange, money } from "@/lib/format";
import type { Tournament } from "@/lib/types";
import StatusBadge from "./StatusBadge";

export default async function TournamentList({ tournaments, empty }: { tournaments: Tournament[]; empty: string }) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = tournaments.filter((t) => (t.end_date ?? t.start_date) >= today && t.status !== "completed");
  const past = tournaments.filter((t) => !upcoming.includes(t)).reverse();
  const taken = await Promise.all(upcoming.map((t) => spotsTaken(t.id)));
  return (
    <>
      <h2 id="upcoming">Upcoming tournaments</h2>
      {upcoming.length === 0 && <div className="card meta">{empty}</div>}
      <div className="grid two">
        {upcoming.map((t, i) => (
          <Link key={t.id} href={`/tournaments/${t.slug}`} className="card tcard">
            <div className="spread">
              <StatusBadge status={t.status} />
              <strong>{money(t.entry_fee_cents)}</strong>
            </div>
            <h3 style={{ marginTop: "0.6rem" }}>{t.name}</h3>
            <div className="meta">{dateRange(t.start_date, t.end_date)}</div>
            <div className="meta">{t.center_name}</div>
            {t.format && <div className="meta">{t.format}</div>}
            {t.kind === "youth" && t.jr_gold_spots && <div className="meta">{t.jr_gold_spots}</div>}
            {t.kind === "adult" && !!t.allow_youth && <div className="meta">Youth bowlers welcome with a parent or guardian waiver</div>}
            {t.capacity ? (
              <div className="meta">{Math.max(t.capacity - taken[i], 0)} of {t.capacity} spots left</div>
            ) : null}
          </Link>
        ))}
      </div>
      {past.length > 0 && (
        <>
          <h2 style={{ marginTop: "1.5rem" }}>Past tournaments</h2>
          <div className="card">
            <table>
              <tbody>
                {past.map((t) => (
                  <tr key={t.id}>
                    <td><Link href={`/tournaments/${t.slug}`}>{t.name}</Link></td>
                    <td className="meta">{dateRange(t.start_date, t.end_date)}</td>
                    <td>{t.live_scoring ? <Link href={`/tournaments/${t.slug}/live`}>Results</Link> : null}</td>
                    <td><Link href={`/tournaments/${t.slug}/entries`}>Entries</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

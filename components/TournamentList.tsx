import { groupOf } from "@/lib/annual";
import Link from "next/link";
import { spotsTaken } from "@/lib/data";
import { dateRange, money } from "@/lib/format";
import { liveHref } from "@/lib/livehost";
import type { Tournament } from "@/lib/types";
import StatusBadge from "./StatusBadge";

export default async function TournamentList({ tournaments, empty, showKind, hidePast, heading = "Upcoming tournaments" }: { tournaments: Tournament[]; empty: string; showKind?: boolean; hidePast?: boolean; heading?: string | null }) {
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = tournaments.filter((t) => (t.end_date ?? t.start_date) >= today && t.status !== "completed");
  const past = tournaments.filter((t) => !upcoming.includes(t)).reverse();
  const taken = await Promise.all(upcoming.map((t) => spotsTaken(t.id)));
  return (
    <>
      {heading ? <h2 id="upcoming">{heading}</h2> : <span id="upcoming" />}
      {upcoming.length === 0 && <div className="card meta">{empty}</div>}
      <div className="grid two">
        {upcoming.map((t, i) => (
          <Link key={t.id} href={`/tournaments/${t.slug}`} className="card tcard">
            <div className="spread">
              <span>
                <StatusBadge status={t.status} />
                {!!t.is_test && <span className="badge test" style={{ marginLeft: ".35rem" }}>Test</span>}
                {showKind && <span className="badge" style={{ marginLeft: ".35rem" }}>TBT {groupOf(t).label}</span>}
              </span>
              <strong>{money(t.entry_fee_cents)}{t.is_doubles ? " per team" : ""}</strong>
            </div>
            <h3 style={{ marginTop: "0.6rem" }}>{t.name}</h3>
            <div className="meta">{dateRange(t.start_date, t.end_date)}</div>
            <div className="meta">{t.center_name}</div>
            {t.format && !t.is_doubles && <div className="meta">{t.format}</div>}
            {t.kind === "youth" && t.jr_gold_spots && <div className="meta">{t.jr_gold_spots}</div>}
            {t.kind === "adult" && !!t.allow_youth && !t.is_doubles && <div className="meta">Youth bowlers welcome with a parent or guardian waiver</div>}
            {t.capacity ? (
              <div className="meta">{Math.max(t.capacity - taken[i], 0)} of {t.capacity} {t.is_doubles ? "team spots" : "spots"} left</div>
            ) : null}
          </Link>
        ))}
      </div>
      {!hidePast && past.length > 0 && (
        <>
          <h2 style={{ marginTop: "1.5rem" }}>Past tournaments</h2>
          <div className="card">
            <table>
              <tbody>
                {past.map((t) => (
                  <tr key={t.id}>
                    <td><Link href={`/tournaments/${t.slug}`}>{t.name}</Link></td>
                    <td className="meta">{dateRange(t.start_date, t.end_date)}</td>
                    <td>{t.live_scoring ? <Link href={liveHref(t)}>Results</Link> : null}</td>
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

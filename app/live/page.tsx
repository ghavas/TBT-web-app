import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import WatchVideo from "@/components/WatchVideo";
import { listTournaments } from "@/lib/data";
import { FINALS_URL } from "@/lib/finalshost";
import { dateRange } from "@/lib/format";
import { LIVE_HEADER, liveBase, liveHref } from "@/lib/livehost";
import type { Tournament } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Live scores" };

// The front page of the live scoring address: every event with live scores.
export default async function LiveHome() {
  if (liveBase() && !(await headers()).get(LIVE_HEADER)) redirect(liveBase());
  const list = (await listTournaments()).filter((t) => t.live_scoring);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const now = list.filter((t) => t.status !== "completed" && t.start_date <= today && (t.end_date ?? t.start_date) >= today);
  const next = list.filter((t) => t.status !== "completed" && t.start_date > today);
  const past = list.filter((t) => !now.includes(t) && !next.includes(t)).reverse();
  const row = (t: Tournament, label: string) => (
    <div className="card spread" key={t.id}>
      <div>
        <h3 style={{ margin: 0 }}>{t.name}</h3>
        <div className="meta">{dateRange(t.start_date, t.end_date)} · {t.center_name}</div>
      </div>
      <Link className="btn small" href={liveHref(t)}>{label}</Link>
    </div>
  );
  return (
    <>
      <div className="spread">
        <h1>Live scores</h1>
        <WatchVideo href={FINALS_URL} />
      </div>
      <h2>Bowling today</h2>
      {now.length ? now.map((t) => row(t, "Live scores")) : <div className="card meta">No tournament is bowling today.</div>}
      {next.length > 0 && <><h2 style={{ marginTop: "1.5rem" }}>Coming up</h2>{next.map((t) => row(t, "Scores page"))}</>}
      {past.length > 0 && <><h2 style={{ marginTop: "1.5rem" }}>Past results</h2>{past.map((t) => row(t, "Results"))}</>}
    </>
  );
}

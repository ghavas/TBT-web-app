import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import LiveBoard from "@/components/LiveBoard";
import WatchVideo from "@/components/WatchVideo";
import { AF_MEMORIAL, featuredEdition } from "@/lib/annual";
import { listTournaments } from "@/lib/data";
import { FINALS_URL, todayInNewYork } from "@/lib/finalshost";
import { dateLabel, dateRange } from "@/lib/format";
import { LIVE_HEADER, liveBase } from "@/lib/livehost";
import { siteUrl } from "@/lib/payments";
import { standingsFor } from "@/lib/standings";

export const dynamic = "force-dynamic";
export const metadata = { title: `${AF_MEMORIAL.fullName}: live scores` };

// The memorial's own scores page: livescoring.…/af-sr-memorial. The address stays the same every year.
export default async function MemorialScores() {
  const onLiveHost = !!(await headers()).get(LIVE_HEADER);
  if (!onLiveHost && liveBase()) redirect(`${liveBase()}${AF_MEMORIAL.path}`);
  const { posted: t, date, title } = featuredEdition(await listTournaments(), AF_MEMORIAL, todayInNewYork());
  const scored = t?.live_scoring ? t : null;
  const details = `${onLiveHost ? siteUrl() : ""}${t ? `/tournaments/${t.slug}` : AF_MEMORIAL.path}`;
  return (
    <>
      <p className="meta"><Link href={details}>← Tournament details</Link></p>
      <div className="spread">
        <h1>{title}: live scores</h1>
        <WatchVideo href={`${onLiveHost ? FINALS_URL : "/finals"}${AF_MEMORIAL.path}`} />
      </div>
      <p className="meta">
        {t ? dateRange(t.start_date, t.end_date) : date ? dateLabel(date) : AF_MEMORIAL.when} · {t ? t.center_name : AF_MEMORIAL.where}
        {t ? ` · ${t.format || `${t.games} games`}` : ""}
      </p>
      {scored
        ? <LiveBoard initial={await standingsFor(scored)} slug={scored.slug} />
        : <div className="card meta">Scores will show here once bowling starts.</div>}
    </>
  );
}

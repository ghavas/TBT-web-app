import Link from "next/link";
import { headers } from "next/headers";
import LiveVideoPlayer from "@/components/LiveVideoPlayer";
import WaitForStream from "@/components/WaitForStream";
import { AF_MEMORIAL, featuredEdition } from "@/lib/annual";
import { listTournaments } from "@/lib/data";
import { FINALS_HEADER, streamable, todayInNewYork } from "@/lib/finalshost";
import { dateLabel, dateRange } from "@/lib/format";
import { liveBase } from "@/lib/livehost";
import { siteUrl } from "@/lib/payments";
import { parseVideo } from "@/lib/video";

export const dynamic = "force-dynamic";
export const metadata = { title: `${AF_MEMORIAL.fullName}: watch live`, description: `Watch the ${AF_MEMORIAL.fullName} live. No account needed.` };

// The memorial's own video page: finals.…/af-sr-memorial. The address stays the same every year.
export default async function MemorialFinals() {
  const site = (await headers()).get(FINALS_HEADER) ? siteUrl() : "";
  const today = todayInNewYork();
  const { posted: t, date, title } = featuredEdition(await listTournaments(), AF_MEMORIAL, today);
  const video = t && streamable([t], today).length ? parseVideo(t.video_url) : null;
  return (
    <>
      <p className="meta"><Link href={`${site}${t ? `/tournaments/${t.slug}` : AF_MEMORIAL.path}`}>← Tournament details</Link></p>
      <div className="spread">
        <h1>{title}: watch live</h1>
        <a className="btn" href={`${liveBase() || "/live"}${AF_MEMORIAL.path}`}>See live scores</a>
      </div>
      <p className="meta">
        {t ? dateRange(t.start_date, t.end_date) : date ? dateLabel(date) : AF_MEMORIAL.when} · {t ? t.center_name : AF_MEMORIAL.where} · Anyone can watch, no account needed.
      </p>
      {video ? <LiveVideoPlayer key={video.link} video={video} /> : (
        <div className="card">
          <WaitForStream />
          <h3>No live stream right now</h3>
          <p className="meta">The video shows up here when the tournament goes live. You can leave this page open.</p>
        </div>
      )}
    </>
  );
}

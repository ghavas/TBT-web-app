import Link from "next/link";
import { headers } from "next/headers";
import LiveVideoPlayer from "@/components/LiveVideoPlayer";
import TestBanner from "@/components/TestBanner";
import WaitForStream from "@/components/WaitForStream";
import { listTournaments } from "@/lib/data";
import { FINALS_HEADER, streamable, todayInNewYork } from "@/lib/finalshost";
import { dateRange } from "@/lib/format";
import { liveBase, liveHref } from "@/lib/livehost";
import { siteUrl } from "@/lib/payments";
import { parseVideo } from "@/lib/video";

export const dynamic = "force-dynamic";
export const metadata = { title: "Watch live", description: "Watch True Bowling Tournaments live. No account needed." };

// The front page of the finals address: every tournament with a live stream. Anyone can watch.
export default async function Finals() {
  const site = (await headers()).get(FINALS_HEADER) ? siteUrl() : "";
  const streams = streamable(await listTournaments(), todayInNewYork())
    .flatMap((t) => { const video = parseVideo(t.video_url); return video ? [{ t, video }] : []; });
  return (
    <>
      <div className="spread">
        <h1>Watch live</h1>
        <a className="btn" href={liveBase() || "/live"}>See live scores</a>
      </div>
      <p className="meta">Live video from our tournaments. Anyone can watch, no account needed.</p>
      {streams.map(({ t, video }) => (
        <section key={t.id} id={t.slug} style={{ marginTop: "1.5rem" }}>
          <TestBanner on={t.is_test} />
          <div className="spread" style={{ marginBottom: "0.75rem" }}>
            <div>
              <h2 style={{ margin: 0 }}>{t.name}</h2>
              <div className="meta">{dateRange(t.start_date, t.end_date)} · {t.center_name}</div>
            </div>
            <div className="row">
              {t.live_scoring ? <Link className="btn small" href={liveHref(t)}>Live scores</Link> : null}
              <Link className="btn ghost small" href={`${site}/tournaments/${t.slug}`}>Tournament details</Link>
            </div>
          </div>
          <LiveVideoPlayer key={video.link} video={video} />
        </section>
      ))}
      {streams.length === 0 && (
        <div className="card">
          <WaitForStream />
          <h3>No live stream right now</h3>
          <p className="meta">The video shows up here when a tournament goes live. You can leave this page open.</p>
          <Link className="btn ghost small" href={site || "/"}>See upcoming tournaments</Link>
        </div>
      )}
    </>
  );
}

import Link from "next/link";
import Flash from "@/components/Flash";
import { saveVideo } from "@/app/actions/admin";
import { listTournaments } from "@/lib/data";
import { streamable, todayInNewYork } from "@/lib/finalshost";
import { dateRange } from "@/lib/format";

export const metadata = { title: "Live streams" };
export const dynamic = "force-dynamic";

export default async function StreamsAdmin({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const events = streamable(await listTournaments(), todayInNewYork());
  return (
    <div style={{ maxWidth: 860 }}>
      <h1>Live streams</h1>
      <p className="meta">
        Go live on Facebook (audience set to Public) or YouTube, then paste the link next to the tournament. It plays on the
        public <Link href="/finals">Watch live</Link> page for everyone, signed in or not. It comes down by itself after the event, or
        clear the box and save to take it down now.
      </p>
      <Flash searchParams={searchParams} />
      {events.map((t) => (
        <form action={saveVideo} className="card" key={`${t.id} ${t.video_url ?? ""}`}>
          <input type="hidden" name="id" value={t.id} />
          <input type="hidden" name="from" value="streams" />
          <label htmlFor={`video_${t.id}`} style={{ marginTop: 0 }}>
            {t.name} <span className="hint">({dateRange(t.start_date, t.end_date)}{t.is_test ? ", test event: only admins see it" : ""})</span>
          </label>
          <div className="row">
            <input id={`video_${t.id}`} name="video_url" defaultValue={t.video_url ?? ""} placeholder="Facebook Live or YouTube link" style={{ flex: "1 1 260px", width: "auto" }} />
            <button className="btn" type="submit">Save video</button>
          </div>
        </form>
      ))}
      {events.length === 0 && (
        <div className="card meta">No current or upcoming tournaments. <Link href="/admin/tournaments/new">Create one</Link> and set it to open or closed to post a stream.</div>
      )}
    </div>
  );
}

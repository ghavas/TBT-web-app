import Link from "next/link";
import { EXTERNAL_STATES, listExternalEvents } from "@/lib/data";
import { dateRange } from "@/lib/format";

export const metadata = { title: "Other tournaments" };
export const dynamic = "force-dynamic";

const NAMES: Record<string, string> = { PA: "Pennsylvania", NJ: "New Jersey", NY: "New York" };

export default async function OtherTournaments({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const state = EXTERNAL_STATES.find((s) => s === (sp.state ?? "").toUpperCase());
  const events = (await listExternalEvents({ upcomingOnly: true })).filter((e) => !state || e.state === state);
  return (
    <>
      <section className="hero">
        <div className="eyebrow">True Bowling Tournaments</div>
        <h1>Other tournaments</h1>
        <p>More events around Pennsylvania, New Jersey and New York, run by other organizers. Each link opens the organizer&apos;s own page, where you register.</p>
      </section>
      <div className="tabs">
        <Link className={!state ? "on" : ""} href="/other-tournaments">All states</Link>
        {EXTERNAL_STATES.map((s) => (
          <Link key={s} className={state === s ? "on" : ""} href={`/other-tournaments?state=${s}`}>{NAMES[s]}</Link>
        ))}
      </div>
      {events.length === 0 && <div className="card meta">No upcoming events listed{state ? ` in ${NAMES[state]}` : ""} yet.</div>}
      <div className="grid two">
        {events.map((e) => (
          <a key={e.id} className="card tcard" href={e.url} target="_blank" rel="noopener noreferrer nofollow">
            <div className="spread"><span className="badge">{NAMES[e.state] ?? e.state}</span><span className="meta">Opens their site ↗</span></div>
            <h3 style={{ marginTop: ".6rem" }}>{e.name}</h3>
            <div className="meta">{dateRange(e.start_date, e.end_date)}</div>
            {(e.center_name || e.city) && <div className="meta">{[e.center_name, e.city].filter(Boolean).join(", ")}</div>}
            {e.notes && <div className="meta">{e.notes}</div>}
          </a>
        ))}
      </div>
      <p className="hint" style={{ marginTop: "1rem" }}>These events aren&apos;t run by True Bowling Tournaments. Check details with each organizer.</p>
    </>
  );
}

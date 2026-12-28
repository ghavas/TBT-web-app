import Link from "next/link";
import { registrationOpen } from "@/lib/data";
import { AF_MEMORIAL, annualEditions, groupOf, nextYearFor, plannedDate } from "@/lib/annual";
import { dateLabel, dateRange } from "@/lib/format";
import type { Tournament } from "@/lib/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function iso(y: number, m: number, d: number) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

// A month calendar of TBT events. Each event links to its sign-up while registration is open,
// otherwise to the tournament page (results, entry list).
export default function EventCalendar({ tournaments, month }: { tournaments: Tournament[]; month: string }) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = first.getUTCDay();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const title = first.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  const on = (day: string) => tournaments.filter((t) => t.start_date <= day && (t.end_date ?? t.start_date) >= day);
  const inMonth = tournaments.filter((t) => t.start_date <= iso(y, m, days) && (t.end_date ?? t.start_date) >= iso(y, m, 1));

  // The yearly memorial always has a line here, with its date once this year's event is posted.
  const { next: memorial } = annualEditions(tournaments, AF_MEMORIAL, today);
  const memorialDay = memorial ? null : plannedDate(AF_MEMORIAL, today); // date set, event not posted yet
  const memorialWhen = memorial
    ? dateRange(memorial.start_date, memorial.end_date)
    : memorialDay ? dateLabel(memorialDay) : `August ${nextYearFor(AF_MEMORIAL, today)}, date to be announced`;

  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  return (
    <section className="card cal" aria-label={`Tournament calendar, ${title}`}>
      <div className="spread cal-head">
        <Link className="btn small ghost" href={`/?month=${prev}#calendar`} aria-label="Previous month">‹</Link>
        <h2 id="calendar" style={{ margin: 0 }}>{title}</h2>
        <Link className="btn small ghost" href={`/?month=${next}#calendar`} aria-label="Next month">›</Link>
      </div>
      <div className="cal-legend meta">
        <span className="cal-tag youth">Youth</span> TBT Youth event <span className="cal-tag adult">Adult</span> TBT Adult event <span className="cal-tag both">Adult/Youth</span> Open to both · tap an event to sign up
      </div>
      <Link href={AF_MEMORIAL.path} className="cal-annual">
        <span className="cal-tag both">{AF_MEMORIAL.group}</span>
        <strong>{AF_MEMORIAL.fullName}</strong>
        <span className="cal-note">{memorialWhen} · {AF_MEMORIAL.where}</span>
      </Link>
      <div className="cal-grid">
        {WEEKDAYS.map((w) => <div key={w} className="cal-wd">{w}</div>)}
        {cells.map((d, i) => {
          if (d === null) return <div key={`e${i}`} className="cal-day blank" />;
          const day = iso(y, m, d);
          const events = on(day);
          const label = new Date(day + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
          return (
            <div key={day} className={`cal-day${events.length || day === memorialDay ? " has" : " empty"}${day === today ? " today" : ""}${day < today ? " past" : ""}`}>
              <div className="cal-num"><span className="cal-full">{label}</span><span className="cal-short">{d}</span></div>
              {day === memorialDay && (
                <Link href={AF_MEMORIAL.path} className="cal-event both">
                  <span className="cal-tag both">{AF_MEMORIAL.group}</span> {AF_MEMORIAL.fullName}
                  <span className="cal-note"> · details to come</span>
                </Link>
              )}
              {events.map((t) => (
                <Link key={t.id} href={registrationOpen(t) ? `/register/${t.slug}` : `/tournaments/${t.slug}`} className={`cal-event ${groupOf(t).tag}`}>
                  <span className={`cal-tag ${groupOf(t).tag}`}>{groupOf(t).label}</span> {!!t.is_test && <span className="badge test">Test</span>} {t.name}
                  {!registrationOpen(t) && <span className="cal-note"> · {day < today ? "results" : "details"}</span>}
                </Link>
              ))}
            </div>
          );
        })}
      </div>
      {inMonth.length === 0 && !memorialDay?.startsWith(month) && <p className="meta" style={{ margin: ".6rem 0 0" }}>No TBT events this month yet.</p>}
    </section>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { AF_MEMORIAL, annualEditions, plannedDate } from "@/lib/annual";
import { listTournaments } from "@/lib/data";
import { dateLabel, dateRange } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: AF_MEMORIAL.fullName };

export default async function AfSrMemorial() {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const { next, last } = annualEditions(await listTournaments(), AF_MEMORIAL, today);
  const day = plannedDate(AF_MEMORIAL, today);
  if (next) redirect(`/tournaments/${next.slug}`);
  return (
    <div className="narrow centered">
      <h1>{AF_MEMORIAL.fullName}</h1>
      <div className="card" style={{ textAlign: "center" }}>
        <p><span className="cal-tag adult">{AF_MEMORIAL.group}</span></p>
        <p><strong>{day ? dateLabel(day) : AF_MEMORIAL.when}</strong><br />{AF_MEMORIAL.where}</p>
        <p className="meta">{day ? "Start time, format, entry fee and other details are still to be determined." : "The next date and time will be announced here."} Registration opens on this page once they&apos;re set.</p>
        {last && <p style={{ margin: 0 }}><Link href={`/tournaments/${last.slug}`}>See the last one: {dateRange(last.start_date, last.end_date)}</Link></p>}
      </div>
    </div>
  );
}

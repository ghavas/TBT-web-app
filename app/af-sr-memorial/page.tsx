import Link from "next/link";
import { redirect } from "next/navigation";
import { AF_MEMORIAL, annualEditions } from "@/lib/annual";
import { listTournaments } from "@/lib/data";
import { dateRange } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: AF_MEMORIAL.name };

export default async function AfSrMemorial() {
  const { next, last } = annualEditions(await listTournaments(), AF_MEMORIAL, new Date().toISOString().slice(0, 10));
  if (next) redirect(`/tournaments/${next.slug}`);
  return (
    <div className="narrow centered">
      <h1>{AF_MEMORIAL.name}</h1>
      <div className="card" style={{ textAlign: "center" }}>
        <p><strong>{AF_MEMORIAL.when}</strong><br />{AF_MEMORIAL.where}</p>
        <p className="meta">The next date and time will be announced here. Registration opens on this page once they&apos;re set.</p>
        {last && <p style={{ margin: 0 }}><Link href={`/tournaments/${last.slug}`}>See the last one: {dateRange(last.start_date, last.end_date)}</Link></p>}
      </div>
    </div>
  );
}

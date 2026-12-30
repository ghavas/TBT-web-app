import { listTournaments } from "@/lib/data";
import TournamentList from "@/components/TournamentList";
import EventCalendar from "@/components/EventCalendar";
import ProShopHours from "@/components/ProShopHours";

export const dynamic = "force-dynamic";

// Home page: a calendar of events, the upcoming list, then Kurt's Pro Shop hours. A calendar of TBT Youth and TBT Adult events (each linked to its sign-up), then every upcoming event in date order.
export default async function Landing({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const tournaments = await listTournaments();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const thisMonth = today.slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month ?? "") ? sp.month! : thisMonth;
  return (
    <>
      <section className="hero">
        <div className="eyebrow">True Bowling Tournaments</div>
        <h1>Tournament calendar</h1>
        <p>Register, pay and follow live scores, all in one place.</p>
        <p className="meta"><a href="#pro-shop">Kurt&apos;s Pro Shop hours</a> at Hudson, Hanover and Boonton Lanes</p>
      </section>
      <EventCalendar tournaments={tournaments} month={month} />
      <TournamentList tournaments={tournaments} showKind hidePast heading="All upcoming tournaments" empty="New tournaments will be posted here soon." />
      <ProShopHours today={today} />
    </>
  );
}

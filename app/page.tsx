import { listTournaments } from "@/lib/data";
import TournamentList from "@/components/TournamentList";

export const dynamic = "force-dynamic";

// Home page: every upcoming TBT Youth and TBT Adult event in date order, so families can pick one straight away.
export default async function Landing() {
  const tournaments = await listTournaments();
  return (
    <>
      <section className="hero">
        <div className="eyebrow">True Bowling Tournaments</div>
        <h1>Upcoming tournaments</h1>
        <p>Register, pay and follow live scores, all in one place.</p>
      </section>
      <TournamentList tournaments={tournaments} showKind hidePast heading={null} empty="New tournaments will be posted here soon." />
    </>
  );
}

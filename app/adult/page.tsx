import Link from "next/link";
import { listTournaments } from "@/lib/data";
import TournamentList from "@/components/TournamentList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Adult Tournaments" };

export default async function AdultPage() {
  const tournaments = await listTournaments({ kind: "adult" });
  return (
    <>
      <section className="hero">
        <div className="eyebrow">True Bowling Tournaments</div>
        <h1>Adult Tournaments</h1>
        <p>
          Tournaments for adult bowlers. Youth bowlers under 18 can enter too, once a parent or guardian completes
          the youth waiver during registration.
        </p>
        <div className="row">
          <a className="btn gold" href="#upcoming">See upcoming events</a>
          <Link className="btn ghost" href="/signup?next=/adult">Create a Bowler Account</Link>
        </div>
      </section>
      <div className="grid three" style={{ marginBottom: "1.5rem" }}>
        <div className="card"><h3>Your format</h3><p className="meta">Each tournament lists its own format, games and divisions.</p></div>
        <div className="card"><h3>Youth welcome</h3><p className="meta">Bowlers under 18 on the first day can enter once a parent or guardian agrees to the youth waiver.</p></div>
        <div className="card"><h3>Live scores</h3><p className="meta">Follow final game scores and standings by division as the event goes.</p></div>
      </div>
      <TournamentList tournaments={tournaments} empty="New adult tournaments will be posted here soon." />
    </>
  );
}

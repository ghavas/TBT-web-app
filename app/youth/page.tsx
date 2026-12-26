import Link from "next/link";
import { listTournaments } from "@/lib/data";
import TournamentList from "@/components/TournamentList";

export const dynamic = "force-dynamic";

export const metadata = { title: "Youth tournaments" };

export default async function YouthPage() {
  const tournaments = await listTournaments({ kind: "youth" });
  return (
    <>
      <section className="hero">
        <div className="eyebrow">True Bowling Tournaments</div>
        <h1>Bowl for scholarships and a Junior Gold spot</h1>
        <p>
          Compete for scholarship money and spots at the USBC Junior Gold Championships. Create a family account,
          add your bowlers, and register and pay in a few minutes.
        </p>
        <div className="row">
          <a className="btn gold" href="#upcoming">See upcoming tournaments</a>
          <Link className="btn ghost" href="/signup">Create a family account</Link>
        </div>
      </section>
      <div className="grid three" style={{ marginBottom: "1.5rem" }}>
        <div className="card"><h3>Scholarships</h3><p className="meta">Every event awards scholarship money to youth bowlers. Each tournament lists how awards are paid.</p></div>
        <div className="card"><h3>Junior Gold spots</h3><p className="meta">Qualifiers award spots at the USBC Junior Gold Championships, held each July.</p></div>
        <div className="card"><h3>Age divisions</h3><p className="meta">Bowlers compete in age divisions set by each tournament, using their age on August 1.</p></div>
      </div>
      <TournamentList tournaments={tournaments} empty="New youth tournaments will be posted here soon." />
      <div className="card spread" style={{ marginTop: "1.5rem" }}>
        <div>
          <h3 style={{ margin: 0 }}>Looking for adult events?</h3>
          <p className="meta" style={{ margin: 0 }}>Adult tournaments are open to youth bowlers too, with a parent or guardian waiver.</p>
        </div>
        <Link className="btn ghost" href="/adult">Adult Tournaments</Link>
      </div>
    </>
  );
}

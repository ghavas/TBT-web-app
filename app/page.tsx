import Link from "next/link";
import { listTournaments } from "@/lib/data";
import { dateLabel } from "@/lib/format";
import type { Tournament } from "@/lib/types";

export const dynamic = "force-dynamic";

function nextUp(list: Tournament[]) {
  const today = new Date().toISOString().slice(0, 10);
  return list.find((t) => (t.end_date ?? t.start_date) >= today && t.status !== "completed");
}

export default async function Landing() {
  const [youth, adult] = await Promise.all([listTournaments({ kind: "youth" }), listTournaments({ kind: "adult" })]);
  const choices = [
    {
      href: "/youth",
      title: "Youth Tournaments",
      text: "Scholarship events and Junior Gold qualifiers for youth bowlers, in age divisions.",
      next: nextUp(youth),
    },
    {
      href: "/adult",
      title: "Adult Tournaments",
      text: "Tournaments for adult bowlers. Youth bowlers can enter with a parent or guardian waiver.",
      next: nextUp(adult),
    },
  ];
  return (
    <>
      <section className="hero">
        <div className="eyebrow">True Bowling Tournaments</div>
        <h1>Choose your tournaments</h1>
        <p>Register, pay and follow live scores, all in one place.</p>
      </section>
      <div className="grid two">
        {choices.map((c) => (
          <Link key={c.href} href={c.href} className="card tcard choice">
            <h2>{c.title}</h2>
            <p className="meta">{c.text}</p>
            <p className="meta">{c.next ? `Next up: ${c.next.name}, ${dateLabel(c.next.start_date)}` : "New events coming soon"}</p>
            <span className="btn gold">See {c.title}</span>
          </Link>
        ))}
      </div>
      <p className="meta" style={{ textAlign: "center", marginTop: "1.2rem" }}>
        Looking for more? See <Link href="/other-tournaments">other tournaments in PA, NJ and DE</Link>.
      </p>
    </>
  );
}

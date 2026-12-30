"use client";
import { useEffect, useState } from "react";
import type { Standings } from "@/lib/standings";
import LiveVideoPlayer from "./LiveVideoPlayer";

// Every open phone asks this often, and the host counts each request, so shorter costs more on a tournament day.
const REFRESH_MS = 20_000;

export default function LiveBoard({ initial, slug }: { initial: Standings; slug: string }) {
  const [data, setData] = useState(initial);
  const [division, setDivision] = useState(initial.divisions[0]?.name ?? "");
  const [view, setView] = useState<"teams" | "bowlers">("teams"); // doubles only
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let stop = false;
    let last = Date.now();
    const tick = async () => {
      last = Date.now();
      try {
        const r = await fetch(`/api/tournaments/${slug}/live`, { cache: "no-store" });
        if (!r.ok) throw new Error();
        const next = (await r.json()) as Standings;
        if (!stop) { setData(next); setStale(false); }
      } catch {
        if (!stop) setStale(true);
      }
    };
    // Checks only while the page is on screen, and catches up right away when someone comes back to it.
    const id = setInterval(() => { if (!document.hidden) tick(); }, REFRESH_MS);
    const back = () => { if (!document.hidden && Date.now() - last >= REFRESH_MS) tick(); };
    document.addEventListener("visibilitychange", back);
    return () => { stop = true; clearInterval(id); document.removeEventListener("visibilitychange", back); };
  }, [slug]);

  const teams = !!data.teams && view === "teams";
  const divisions = teams ? data.teams! : data.divisions;
  const current = divisions.find((d) => d.name === division) ?? divisions[0];
  const lastGame = Math.max(0, ...data.divisions.flatMap((d) => d.rows.map((r) => r.gamesBowled)));

  return (
    <>
      <p className="meta">
        <span className="pulse" /> Final game scores · {lastGame ? `through game ${lastGame} of ${data.tournament.games}` : "bowling hasn't started"} · updates every 20 seconds, last at <span suppressHydrationWarning>{new Date(data.updatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
        {stale ? " · reconnecting…" : ""}
      </p>
      {/* Beside the scores, next to the last game, on wide screens; above them on phones. It appears by itself once a link is added. */}
      <div className={data.video ? `with-video${data.tournament.games > 6 ? " stacked" : ""}` : undefined}>
      {data.video && <LiveVideoPlayer key={data.video.link} video={data.video} />}
      <div className="live-scores">
      {data.divisions.length === 0 ? (
        <div className="card meta">Scores will show here once bowling starts.</div>
      ) : (
        <>
          {data.teams && (
            <div className="tabs">
              {(["teams", "bowlers"] as const).map((v) => (
                <a key={v} href="#" className={view === v ? "on" : ""} onClick={(e) => { e.preventDefault(); setView(v); }}>
                  {v === "teams" ? "Team standings" : "Each bowler"}
                </a>
              ))}
            </div>
          )}
          {(!data.teams || divisions.length > 1) && <div className="tabs">
            {divisions.map((d) => (
              <a key={d.name} href="#" className={d.name === current?.name ? "on" : ""} onClick={(e) => { e.preventDefault(); setDivision(d.name); }}>
                {d.name}
              </a>
            ))}
          </div>}
          <div className="card table-wrap">
            <table className="leader">
              <thead>
                <tr>
                  <th>#</th><th>{teams ? "Team" : "Bowler"}</th>
                  {Array.from({ length: data.tournament.games }, (_, i) => <th key={i} className="num">G{i + 1}</th>)}
                  <th className="num">Total</th><th className="num">Avg</th>
                </tr>
              </thead>
              <tbody>
                {current?.rows.map((r, i) => (
                  <tr key={r.entryId} className={i < 3 && r.total > 0 ? "top" : ""}>
                    <td className="rank">{i + 1}</td>
                    <td>
                      {r.name}
                      {r.lane && <div className="meta">Lane {r.lane}{r.squad ? ` · ${r.squad}` : ""}</div>}
                    </td>
                    {r.games.map((g, j) => (
                      <td key={j} className="num">{g ?? ""}</td>
                    ))}
                    <td className="num"><strong>{r.total}</strong></td>
                    <td className="num">{r.average ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      </div>
      </div>
    </>
  );
}

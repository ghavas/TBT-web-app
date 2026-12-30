"use client";
import { useMemo, useState } from "react";

export type ConsoleEntry = {
  id: number;
  name: string;
  division: string;
  squad: string | null;
  lane: string | null;
  games: Record<number, number>;
};

async function save(entryId: number, game: number, total: number | null) {
  const r = await fetch("/api/admin/scores", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ entryId, game, total }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Couldn't save");
}

export default function ScoringConsole({ entries: initial, games, slug, divisions }: { entries: ConsoleEntry[]; games: number; slug: string; divisions: string[] }) {
  const [entries, setEntries] = useState(initial);
  const [query, setQuery] = useState("");
  const [division, setDivision] = useState("All");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .filter((e) => division === "All" || e.division === division)
      .filter((e) => !q || `${e.name} ${e.lane ?? ""} ${e.squad ?? ""}`.toLowerCase().includes(q))
      .sort((a, b) => (a.lane ?? "zzz").localeCompare(b.lane ?? "zzz", undefined, { numeric: true }) || a.name.localeCompare(b.name));
  }, [entries, query, division]);

  function set(entryId: number, g: number, value: number | null) {
    setEntries((list) =>
      list.map((e) => {
        if (e.id !== entryId) return e;
        const next = { ...e.games };
        if (value === null) delete next[g]; else next[g] = value;
        return { ...e, games: next };
      }),
    );
  }

  async function commit(entryId: number, g: number, raw: string) {
    const before = entries.find((x) => x.id === entryId)?.games[g] ?? null;
    const value = raw.trim() === "" ? null : Number(raw);
    if (value !== null && (!Number.isInteger(value) || value < 0 || value > 300)) {
      setStatus("error"); setError("A game score is 0 to 300."); return;
    }
    if (value === before) return;
    set(entryId, g, value);
    setStatus("saving");
    try { await save(entryId, g, value); setStatus("saved"); setError(""); }
    catch (err) { set(entryId, g, before); setStatus("error"); setError((err as Error).message); }
  }

  return (
    <>
      <div className="spread" style={{ marginBottom: "1rem" }}>
        <p className="hint" style={{ margin: 0 }}>Enter each final game score. It saves when you leave the box, and the live page shows it within 30 seconds.</p>
        <div className="row">
          <span className="meta" role="status">
            {status === "saving" && "Saving…"}
            {status === "saved" && "Saved"}
            {status === "error" && <span style={{ color: "var(--bad)" }}>{error}</span>}
          </span>
          <a className="btn ghost small" href={`/tournaments/${slug}/live`} target="_blank" rel="noreferrer">Open live page</a>
        </div>
      </div>
      <div className="row" style={{ marginBottom: "1rem" }}>
        <select value={division} onChange={(e) => setDivision(e.target.value)} style={{ maxWidth: 200 }} aria-label="Division">
          <option>All</option>
          {divisions.map((d) => <option key={d}>{d}</option>)}
        </select>
        <input placeholder="Find a bowler, lane or squad" value={query} onChange={(e) => setQuery(e.target.value)} style={{ maxWidth: 320 }} />
      </div>
      {entries.length === 0 ? (
        <div className="card meta">Paid entries show here, ready to score.</div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Lane</th><th>Bowler</th>
                {Array.from({ length: games }, (_, i) => <th key={i} className="num">Game {i + 1}</th>)}
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => (
                <tr key={e.id}>
                  <td>{e.lane ?? "-"}</td>
                  <td>{e.name}<div className="meta">{e.division}{e.squad ? ` · ${e.squad}` : ""}</div></td>
                  {Array.from({ length: games }, (_, i) => (
                    <td key={i} className="num">
                      <input
                        key={`${e.id}-${i}-${e.games[i + 1] ?? ""}`}
                        defaultValue={e.games[i + 1] ?? ""}
                        inputMode="numeric"
                        style={{ width: 64, textAlign: "right" }}
                        aria-label={`${e.name} game ${i + 1}`}
                        onBlur={(ev) => commit(e.id, i + 1, ev.currentTarget.value)}
                        onKeyDown={(ev) => { if (ev.key === "Enter") ev.currentTarget.blur(); }}
                      />
                    </td>
                  ))}
                  <td className="num"><strong>{Object.values(e.games).reduce((s, g) => s + g, 0)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

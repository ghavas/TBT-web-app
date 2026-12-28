"use client";
import { useState } from "react";
import type { Pot } from "@/lib/doubles";

export type Choice = { id: number; name: string; note: string; disabled: boolean };
type Side = { choices: Choice[]; picked: number | null; pots: string[] };

const dollars = (c: number) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

// The two bowlers on a doubles team, with each one's own side pots and a running total.
export default function DoublesPicker({ adult, junior, pots, teamFee, addHref }: { adult: Side; junior: Side; pots: Pot[]; teamFee: number; addHref: string }) {
  const [chosen, setChosen] = useState({ adult: adult.pots, junior: junior.pots });
  const potsCents = (["adult", "junior"] as const).reduce((s, k) => s + pots.filter((p) => chosen[k].includes(p.name)).reduce((x, p) => x + p.cents, 0), 0);
  const toggle = (k: "adult" | "junior", name: string) =>
    setChosen((c) => ({ ...c, [k]: c[k].includes(name) ? c[k].filter((n) => n !== name) : [...c[k], name] }));

  const side = (k: "adult" | "junior", title: string, s: Side, prize: string) => (
    <div className="card" style={{ background: "var(--card-2)" }}>
      <h3>{title}</h3>
      {s.choices.length === 0 ? (
        <p className="meta">You don&apos;t have {k === "adult" ? "an adult" : "a junior"} on your account yet. <a href={addHref}>Add one</a></p>
      ) : (
        <select name={k} aria-label={title} defaultValue={s.picked ?? ""} required>
          <option value="" disabled>Choose a bowler…</option>
          {s.choices.map((c) => <option key={c.id} value={c.id} disabled={c.disabled}>{c.name}{c.note ? ` (${c.note})` : ""}</option>)}
        </select>
      )}
      {pots.length > 0 && (
        <fieldset style={{ border: 0, padding: 0, margin: ".9rem 0 0" }}>
          <legend><strong>Side pots</strong> <span className="hint">optional, {prize}</span></legend>
          {pots.map((p) => (
            <label key={p.name} className="inline" style={{ margin: ".4rem 0 0" }}>
              <input type="checkbox" name={`pot_${k}`} value={p.name} checked={chosen[k].includes(p.name)} onChange={() => toggle(k, p.name)} />
              <span>{p.name}: {dollars(p.cents)}</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );

  return (
    <>
      {side("adult", "Adult", adult, "pays cash")}
      {side("junior", "Junior", junior, "pays SMART scholarship")}
      <p><a href={addHref}>+ Add another bowler</a></p>
      <table style={{ marginBottom: "1rem" }} aria-live="polite">
        <tbody>
          <tr><th>Team entry fee</th><td className="num">{dollars(teamFee)}</td></tr>
          {pots.length > 0 && <tr><th>Side pots</th><td className="num">{dollars(potsCents)}</td></tr>}
          <tr><th>Total to pay</th><td className="num"><strong>{dollars(teamFee + potsCents)}</strong></td></tr>
        </tbody>
      </table>
    </>
  );
}

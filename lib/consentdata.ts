import "server-only";
import { entriesById, type EntryRow } from "./data";
import { get } from "./db";
import { bowlsIn, seasonStartYearFor } from "./format";

export type ConsentEntry = EntryRow & { center_name: string; end_date: string | null };

// Youth bowlers in an adult event need USBC's Consent Form on file before they bowl.
export function consentNeeded(e: Pick<EntryRow, "tournament_kind" | "date_of_birth" | "start_date" | "status">) {
  return e.tournament_kind === "adult" && e.status !== "cancelled" && e.status !== "refunded"
    && bowlsIn(e.date_of_birth, seasonStartYearFor(e.start_date)).label === "Youth";
}

export async function consentEntry(id: number): Promise<ConsentEntry | null> {
  const [e] = Number.isInteger(id) ? await entriesById([id]) : [];
  if (!e) return null;
  const t = await get<{ center_name: string; end_date: string | null }>("SELECT center_name, end_date FROM tournaments WHERE id = ?", [e.tournament_id]);
  return { ...e, center_name: t?.center_name ?? "", end_date: t?.end_date ?? null };
}

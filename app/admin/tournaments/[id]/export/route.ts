import { currentUser, isAdmin } from "@/lib/auth";
import { entriesForTournament, tournamentById } from "@/lib/data";
import { entryPots } from "@/lib/doubles";
import { ageOnAugustFirst, bowlsIn, seasonStartYearFor, genderLabel } from "@/lib/format";

function csvCell(v: unknown) {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // keep spreadsheet apps from running cell text as a formula
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!isAdmin(user)) return new Response("Not allowed", { status: 403 });
  const { id } = await ctx.params;
  const t = await tournamentById(Number(id));
  if (!t) return new Response("Not found", { status: 404 });
  const rows = await entriesForTournament(t.id);
  const season = seasonStartYearFor(t.start_date);
  const header = [
    "Entry ID", "Status", "Division", "Bowler first", "Bowler last", "Bowls in", "Gender", "Date of birth", "Age Aug 1",
    "USBC ID", "Average", "Family member", "Squad", "Lane", "Amount", "Paid by", "Payment code", "Paid at",
    "Parent first", "Parent last", "Parent email", "Parent phone", "Consent given", "Youth waiver signed by", "Youth waiver signed at", "Rule 400 SMART waiver signed by", "Rule 400 SMART waiver signed at", "Registered", "Doubles partner", "Side pots",
  ];
  const lines = rows.map((e) => [
    e.id, e.status, e.division, e.bowler_first, e.bowler_last, bowlsIn(e.date_of_birth, undefined, e.is_senior).label, genderLabel(e), e.date_of_birth,
    e.date_of_birth ? ageOnAugustFirst(e.date_of_birth, season) : "", e.usbc_id, e.average, e.is_family ? "Yes" : "No - not registered", e.squad, e.lane,
    (e.amount_cents / 100).toFixed(2), e.payment_method, e.payment_ref, e.paid_at, e.account_first, e.account_last,
    e.account_email, e.account_phone, e.consent_at, e.waiver_name, e.waiver_at, e.rule400_name, e.rule400_at, e.created_at,
    e.partner_last ? `${e.partner_first} ${e.partner_last}` : "", entryPots(e.side_pots).map((p) => `${p.name} $${(p.cents / 100).toFixed(2)}`).join("; "),
  ]);
  const csv = [header, ...lines].map((r) => r.map(csvCell).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${t.slug}-entries.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

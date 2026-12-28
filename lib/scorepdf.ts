import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { Standings } from "./standings";
import type { Tournament } from "./types";

const NAVY = rgb(0.04, 0.1, 0.19);
const GREY = rgb(0.4, 0.4, 0.4);
const STRIPE = rgb(0.95, 0.95, 0.93);
const PAGE_W = 792; // US letter, landscape
const PAGE_H = 612;
const M = 36;

// The built-in PDF fonts can't draw every character, so swap any they can't for a close plain letter.
function safe(font: PDFFont, s: string) {
  const plain = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  let out = "";
  for (const ch of plain) {
    try { font.encodeText(ch); out += ch; } catch { out += "?"; }
  }
  return out;
}

function fit(font: PDFFont, s: string, size: number, width: number) {
  let t = safe(font, s);
  if (font.widthOfTextAtSize(t, size) <= width) return t;
  while (t.length > 1 && font.widthOfTextAtSize(t + "…".replace("…", "..."), size) > width) t = t.slice(0, -1);
  return t + "...";
}

function longDate(iso: string) {
  const d = new Date(iso + (iso.length === 10 ? "T12:00:00" : ""));
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" });
}

// Standings as they stood after a given game: later games dropped, totals and order worked out again.
export function throughGame(s: Standings, game: number): Standings {
  const cut = (list: Standings["divisions"]) =>
    list.map((d) => ({
      name: d.name,
      rows: d.rows
        .map((r) => {
          const games = r.games.slice(0, game);
          const bowled = games.filter((g) => g !== null) as number[];
          const total = bowled.reduce((a, b) => a + b, 0);
          return { ...r, games, total, gamesBowled: bowled.length, average: bowled.length ? Math.round((total / bowled.length) * 10) / 10 : null };
        })
        .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
    }));
  return { ...s, tournament: { ...s.tournament, games: game }, divisions: cut(s.divisions), teams: s.teams && cut(s.teams) };
}

export async function scoresPdf(t: Tournament, s: Standings, opts: { game?: number } = {}): Promise<Uint8Array> {
  if (opts.game) s = throughGame(s, opts.game);
  const doc = await PDFDocument.create();
  doc.setTitle(`${t.name} scores${opts.game ? ` after game ${opts.game}` : ""}`);
  doc.setCreator("True Bowling Tournaments");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const games = s.tournament.games;
  const fixed = { place: 34, squad: 54, lane: 40, total: 52, avg: 48 };
  const usable = PAGE_W - 2 * M;
  const gameW = Math.max(26, Math.min(42, (usable - 200 - fixed.place - fixed.squad - fixed.lane - fixed.total - fixed.avg) / Math.max(games, 1)));
  const nameW = usable - fixed.place - fixed.squad - fixed.lane - fixed.total - fixed.avg - gameW * games;
  const cols: { label: string; w: number; align: "l" | "r" }[] = [
    { label: "Place", w: fixed.place, align: "r" },
    { label: "Bowler", w: nameW, align: "l" },
    { label: "Squad", w: fixed.squad, align: "l" },
    { label: "Lane", w: fixed.lane, align: "l" },
    ...Array.from({ length: games }, (_, i) => ({ label: `G${i + 1}`, w: gameW, align: "r" as const })),
    { label: "Total", w: fixed.total, align: "r" },
    { label: "Avg", w: fixed.avg, align: "r" },
  ];
  const ROW = 17;
  const printed = new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });

  let page: PDFPage;
  let y = 0;

  const newPage = () => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    y = PAGE_H - M;
    const title = `${t.name}${opts.game ? (opts.game === t.games ? " - final, all games" : ` - after game ${opts.game} of ${t.games}`) : " - all games"}`;
    page.drawText(fit(bold, title, 16, usable), { x: M, y: y - 16, size: 16, font: bold, color: NAVY });
    const sub = [longDate(t.start_date), t.center_name, s.tournament.format].filter(Boolean).join("  ·  ");
    page.drawText(fit(font, sub, 10, usable), { x: M, y: y - 31, size: 10, font, color: GREY });
    y -= 46;
  };

  const cell = (text: string, x: number, w: number, align: "l" | "r", f: PDFFont, size: number, yy: number) => {
    const t2 = fit(f, text, size, w - 6);
    const tw = f.widthOfTextAtSize(t2, size);
    page.drawText(t2, { x: align === "r" ? x + w - 3 - tw : x + 3, y: yy, size, font: f, color: NAVY });
  };

  const header = () => {
    page.drawRectangle({ x: M, y: y - ROW + 4, width: usable, height: ROW, color: NAVY });
    let x = M;
    for (const c of cols) {
      const t2 = c.label;
      const tw = bold.widthOfTextAtSize(t2, 9);
      page.drawText(t2, { x: c.align === "r" ? x + c.w - 3 - tw : x + 3, y: y - 8, size: 9, font: bold, color: rgb(1, 0.82, 0.2) });
      x += c.w;
    }
    y -= ROW;
  };

  newPage();
  // Doubles: team standings first, then every bowler on their own, which is what side pots are paid from.
  const sections = [
    ...(s.teams ?? []).map((d) => ({ ...d, name: `${d.name}: teams`, label: "Team" })),
    ...s.divisions.map((d) => ({ ...d, name: s.teams ? `${d.name}: each bowler` : d.name, label: "Bowler" })),
  ];
  if (!s.divisions.length) {
    page!.drawText("No paid entries yet.", { x: M, y: y - 14, size: 11, font, color: GREY });
  }
  for (const div of sections) {
    cols[1].label = div.label;
    if (y - 22 - ROW * 2 < M + 20) newPage();
    page!.drawText(safe(bold, div.name), { x: M, y: y - 14, size: 12, font: bold, color: NAVY });
    y -= 22;
    header();
    let place = 0;
    let prevTotal: number | null = null;
    div.rows.forEach((r, i) => {
      if (y - ROW < M + 20) { newPage(); page.drawText(safe(bold, `${div.name} (continued)`), { x: M, y: y - 14, size: 12, font: bold, color: NAVY }); y -= 22; header(); }
      if (r.total !== prevTotal) place = i + 1;
      prevTotal = r.total;
      if (i % 2 === 1) page.drawRectangle({ x: M, y: y - ROW + 4, width: usable, height: ROW, color: STRIPE });
      const values = [
        r.gamesBowled ? String(place) : "",
        r.name,
        r.squad ?? "",
        r.lane ?? "",
        ...r.games.map((g) => (g === null ? "" : String(g))),
        r.gamesBowled ? String(r.total) : "",
        r.average === null ? "" : r.average.toFixed(1),
      ];
      let x = M;
      cols.forEach((c, j) => { cell(values[j], x, c.w, c.align, j === cols.length - 2 ? bold : font, 10, y - 9); x += c.w; });
      page.drawLine({ start: { x: M, y: y - ROW + 4 }, end: { x: M + usable, y: y - ROW + 4 }, thickness: 0.4, color: rgb(0.8, 0.8, 0.8) });
      y -= ROW;
    });
    y -= 12;
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => {
    const foot = `Printed ${printed}  ·  Page ${i + 1} of ${pages.length}  ·  Paid entries only; blank boxes are games not yet entered`;
    p.drawText(foot, { x: M, y: M - 14, size: 8, font, color: GREY });
  });
  return doc.save();
}

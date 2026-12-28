import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { Strokes } from "./strokes";

function safe(font: PDFFont, s: string) {
  let out = "";
  for (const ch of s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")) {
    try { font.encodeText(ch); out += ch; } catch { out += "?"; }
  }
  return out;
}

const INK = rgb(0.05, 0.12, 0.45);

function write(page: PDFPage, font: PDFFont, text: string, x: number, y: number, width: number) {
  const t = safe(font, text);
  let size = 11;
  while (size > 6 && font.widthOfTextAtSize(t, size) > width) size -= 0.5;
  page.drawText(t, { x, y, size, font, color: INK });
}

// Fits the signature on its line, keeping its shape.
function sign(page: PDFPage, strokes: Strokes, x: number, y: number, width: number, height: number) {
  const xs = strokes.flat().map((p) => p[0]), ys = strokes.flat().map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min(width / Math.max(x1 - x0, 1), height / Math.max(y1 - y0, 1));
  const at = ([px, py]: [number, number]) => ({ x: x + (px - x0) * k, y: y + (y1 - py) * k });
  for (const s of strokes) {
    if (s.length === 1) page.drawCircle({ ...at(s[0]), size: 0.6, color: INK });
    for (let i = 1; i < s.length; i++) page.drawLine({ start: at(s[i - 1]), end: at(s[i]), thickness: 1.1, color: INK, lineCap: 1 });
  }
}

export type Signer = { name: string; usbc: string; strokes: Strokes };

// Fills in the official form as it is, then adds a second page recording which event it's for and how it was signed.
export async function filledConsentForm(blank: Uint8Array | string, o: {
  athlete: Signer; parent: Signer | null; date: string; event: string; eventDate: string; center: string; signedAt: string; account: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.load(blank);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const page = doc.getPage(0);
  const block = (s: Signer, name: number, sig: number, usbcWidth: number) => {
    write(page, font, s.name, 109, name, 186);
    if (s.usbc) write(page, font, s.usbc, 344, name, usbcWidth);
    sign(page, s.strokes, 92, sig, 205, 19);
    write(page, font, o.date, 336, sig, 200);
  };
  block(o.athlete, 181, 156.5, 198);
  if (o.parent) block(o.parent, 98.5, 74, 138);

  const rec = doc.addPage([612, 792]);
  rec.drawText("Signing record", { x: 54, y: 720, size: 18, font: bold });
  const lines: [string, string][] = [
    ["Event", o.event], ["Event date", o.eventDate], ["Bowling center", o.center], ["Athlete", o.athlete.name],
    ["Parent or guardian", o.parent?.name ?? "Not required (athlete is 18 or older)"],
    ["Signed", o.signedAt], ["Signed from the account of", o.account],
    ["How", "Signed on screen at truebowlingtournaments.com, after agreeing to sign electronically"],
  ];
  lines.forEach(([k, v], i) => {
    rec.drawText(k, { x: 54, y: 685 - i * 24, size: 10, font: bold });
    write(rec, font, v, 215, 685 - i * 24, 345);
  });
  doc.setTitle(`USBC Consent Form: ${o.athlete.name}, ${o.event}`);
  return doc.save();
}

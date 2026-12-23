// Gutschein-PDF (A4), gleiches Design wie gutschein.vietbowlmitte.de:
// dunkler Kopf mit Logo, Karte mit Betrag, Gruß, QR-Code + Code unten links, Kundenfoto oder Sektgläser als Kartenhintergrund.
import { PDFDocument, rgb, StandardFonts, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } from "npm:pdf-lib@1.17.1";
import fontkit from "npm:@pdf-lib/fontkit@1.1.1";
import QRCode from "npm:qrcode@1.5.3";
import { LOGO_PATHS } from "./logo.ts";

export type VoucherPdf = {
  code: string; value: number; message?: string | null; validUntil: string; createdAt: string;
  orderNo: string; photo?: { bytes: Uint8Array; type: "jpg" | "png" } | null;
};

const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
const C = {
  bg: hex("#15110E"), card: hex("#1F1915"), line: hex("#3A3029"), orange: hex("#F68712"), gold: hex("#F5CF4F"),
  ink: hex("#F4ECE5"), soft: hex("#AA9D92"), dark: hex("#1F1915"), grey: hex("#6B5D55"), rule: hex("#E6DCD5"),
  white: rgb(1, 1, 1), tint: hex("#FFF7EE"),
};
const FONT_URLS = {
  display: "https://gutschein.vietbowlmitte.de/fonts/BagelFatOne-latin.ttf",
  regular: "https://gutschein.vietbowlmitte.de/fonts/BeVietnamPro-Regular.ttf",
  semibold: "https://gutschein.vietbowlmitte.de/fonts/BeVietnamPro-SemiBold.ttf",
  bold: "https://gutschein.vietbowlmitte.de/fonts/BeVietnamPro-Bold.ttf",
};
const fontCache: Record<string, Uint8Array | null> = {};
export async function fontBytes(k: keyof typeof FONT_URLS) {
  if (k in fontCache) return fontCache[k];
  try { const r = await fetch(FONT_URLS[k]); fontCache[k] = r.ok ? new Uint8Array(await r.arrayBuffer()) : null; }
  catch { fontCache[k] = null; }
  return fontCache[k];
}
export const euro = (n: number) => n.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
const dmy = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${d}.${m}.${y}`; };

let DEFAULT_IMG: Uint8Array | null = null;
async function defaultImage() {
  if (!DEFAULT_IMG) {
    const r = await fetch("https://gutschein.vietbowlmitte.de/img/default-card.jpg");
    if (!r.ok) throw new Error("default image " + r.status);
    DEFAULT_IMG = new Uint8Array(await r.arrayBuffer());
  }
  return DEFAULT_IMG;
}

// Eine Seite pro Gutschein; Schriften und Kartenbild werden nur einmal eingebettet.
export async function buildVoucherPdf(input: VoucherPdf | VoucherPdf[]): Promise<Uint8Array> {
  const list = Array.isArray(input) ? input : [input];
  const v0 = list[0];
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(list.length > 1 ? `${list.length} Gutscheine VietBowl` : `Gutschein ${v0.code}`); doc.setAuthor("VietBowl Potsdamer Platz");
  const emb = async (k: keyof typeof FONT_URLS, fb: StandardFonts) => {
    const b = await fontBytes(k); return b ? await doc.embedFont(b, { subset: k !== "display" }) : await doc.embedFont(fb);
  };
  const F = {
    display: await emb("display", StandardFonts.HelveticaBold), reg: await emb("regular", StandardFonts.Helvetica),
    semi: await emb("semibold", StandardFonts.HelveticaBold), bold: await emb("bold", StandardFonts.HelveticaBold),
  };
  const W = 595.28, H = 841.89, M = 45;
  const bgImg = v0.photo
    ? (v0.photo.type === "png" ? await doc.embedPng(v0.photo.bytes) : await doc.embedJpg(v0.photo.bytes))
    : await doc.embedJpg(await defaultImage());
  for (const v of list) {
  const p = doc.addPage([W, H]);
  const text = (s: string, x: number, y: number, size: number, font = F.reg, color = C.dark) => p.drawText(s, { x, y, size, font, color });
  const right = (s: string, xr: number, y: number, size: number, font = F.reg, color = C.dark) =>
    p.drawText(s, { x: xr - font.widthOfTextAtSize(s, size), y, size, font, color });
  const wrap = (s: string, font: typeof F.reg, size: number, maxW: number) => {
    const out: string[] = []; let line = "";
    for (const w of s.split(/\s+/).filter(Boolean)) {
      const t = line ? line + " " + w : w;
      if (font.widthOfTextAtSize(t, size) <= maxW) line = t; else { if (line) out.push(line); line = w; }
    }
    if (line) out.push(line); return out;
  };

  // Bild füllt das Rechteck (wie CSS object-fit: cover), Rest abgeschnitten
  const drawCover = (img: { width: number; height: number }, x: number, y: number, w: number, h: number, align: "center" | "right") => {
    const sc = Math.max(w / img.width, h / img.height), iw = img.width * sc, ih = img.height * sc;
    const ix = align === "right" ? x + w - iw : x + (w - iw) / 2;
    p.pushOperators(pushGraphicsState(), rectangle(x, y, w, h), clip(), endPath());
    p.drawImage(img as any, { x: ix, y: y + (h - ih) / 2, width: iw, height: ih });
    p.pushOperators(popGraphicsState());
  };

  // ---------- Kopf ----------
  const bandH = 440;
  p.drawRectangle({ x: 0, y: H - bandH, width: W, height: bandH, color: C.bg });
  const ls = 125 / 712; // Logo 125pt breit
  for (const d of LOGO_PATHS) p.drawSvgPath(d, { x: M - 84 * ls, y: H - 34 + 99 * ls, scale: ls, color: C.orange });
  right("Gutschein", W - M, H - 62, 22, F.display, C.ink);
  right("VietBowl Potsdamer Platz", W - M, H - 80, 10, F.reg, C.soft);

  // ---------- Karte ----------
  const cx = M, cw = W - 2 * M, ctop = H - 118, cbot = H - bandH;
  p.drawRectangle({ x: cx, y: cbot, width: cw, height: ctop - cbot, color: C.card, borderColor: C.line, borderWidth: 0.8 });
  // Kartenhintergrund über die ganze Karte, links in die Kartenfarbe auslaufend:
  // Kundenfoto (im Browser schon als 1280×800 mit Verlauf aufbereitet) oder die Sektgläser
  drawCover(bgImg, cx, cbot, cw, ctop - cbot, "right");
  const pad = 28;
  const amt = euro(v.value).replace(",00", "");
  text(amt, cx + pad, ctop - pad - 50, 54, F.display, C.gold);
  if (v.message) {
    wrap(v.message, F.semi, 15, 205).slice(0, 5).forEach((l, i) => text(l, cx + pad, ctop - pad - 88 - i * 20, 15, F.semi, C.ink));
  }
  // QR + Code unten links
  const qrBox = 92, qx = cx + pad, qy = cbot + pad;
  p.drawRectangle({ x: qx, y: qy, width: qrBox, height: qrBox, color: C.white });
  const qr = QRCode.create(`https://gutschein.vietbowlmitte.de/mitarbeiter/#${v.code}`, { errorCorrectionLevel: "M" });
  const n = qr.modules.size, cell = (qrBox - 12) / n;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.modules.get(r, c))
    p.drawRectangle({ x: qx + 6 + c * cell, y: qy + qrBox - 6 - (r + 1) * cell, width: cell + 0.05, height: cell + 0.05, color: C.bg });
  text(v.code, qx + qrBox + 12, qy + 30, 13, F.bold, C.orange);
  text(`Gültig bis ${dmy(v.validUntil)}`, qx + qrBox + 12, qy + 15, 8.5, F.reg, C.soft);

  // ---------- Oranger Streifen ----------
  p.drawRectangle({ x: 0, y: H - bandH - 8.5, width: W, height: 8.5, color: C.orange });

  // ---------- Einlösen + Daten ----------
  const by0 = H - bandH - 50;
  text("So lösen Sie ein", M, by0, 15, F.display, C.bg);
  const steps = [
    "Vor dem Bezahlen den QR-Code zeigen, ausgedruckt oder auf dem Handy.",
    "Wir ziehen den Betrag ab. Der Rest bleibt auf dem Gutschein und kann später genutzt werden.",
  ];
  let yy = by0 - 24;
  steps.forEach((s, i) => {
    text(`${i + 1}.`, M, yy, 10.5, F.semi, C.dark);
    wrap(s, F.reg, 10.5, 215).forEach((l) => { text(l, M + 14, yy, 10.5, F.reg, C.dark); yy -= 14.5; });
    yy -= 6;
  });
  const tx = 310, tw = W - M - tx;
  text("Gutscheindaten", tx, by0, 15, F.display, C.bg);
  const rows: [string, string][] = [["Wert", euro(v.value)], ["Code", v.code], ["Gekauft am", dmy(v.createdAt)], ["Gültig bis", dmy(v.validUntil)], ["Bestellnummer", v.orderNo]];
  let ty = by0 - 26;
  for (const [k, val] of rows) {
    text(k, tx, ty, 10.5, F.reg, C.dark); right(val, tx + tw, ty, 10.5, F.semi, C.dark);
    p.drawLine({ start: { x: tx, y: ty - 7 }, end: { x: tx + tw, y: ty - 7 }, thickness: 0.6, color: C.rule });
    ty -= 24;
  }
  // Gut zu wissen
  const gy = Math.min(yy, ty) - 70;
  p.drawRectangle({ x: M, y: gy, width: W - 2 * M, height: 50, color: C.tint, borderColor: C.orange, borderWidth: 0.9, borderDashArray: [3, 2] });
  const note = "Gut zu wissen: Einlösbar nur bei VietBowl Potsdamer Platz. Teileinlösung möglich, keine Barauszahlung. Bitte den Code wie Bargeld behandeln.";
  wrap(note, F.reg, 10, W - 2 * M - 28).forEach((l, i) => text(l, M + 14, gy + 30 - i * 14, 10, i === 0 ? F.reg : F.reg, C.dark));

  // ---------- Fuß ----------
  text("VietBowl Potsdamer Platz", M, 62, 8.5, F.bold, C.dark);
  text("Marlene-Dietrich-Platz 1, 10785 Berlin", M, 50, 8.5, F.reg, C.grey);
  text("Täglich 11:30–23:00 · 030 25931200", M, 38, 8.5, F.reg, C.grey);
  right("potsdamerplatz@vietbowl.de", W - M, 62, 8.5, F.reg, C.grey);
  right("vietbowlmitte.de", W - M, 50, 8.5, F.reg, C.grey);
  right("Vietbowl Mitte GmbH", W - M, 38, 8.5, F.reg, C.grey);
  if (list.length > 1) right(`Gutschein ${list.indexOf(v) + 1} von ${list.length}`, W - M, H - 96, 9, F.semi, C.gold);
  }
  return await doc.save();
}

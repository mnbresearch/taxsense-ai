/**
 * READ A FILE IN THE BROWSER, KEEPING WHERE EACH LINE CAME FROM.
 *
 * PDF (locked ones too, once the password is given), Word, Excel, CSV and text.
 * The file is opened on the person's own computer; only what the page then does
 * with the text can send anything anywhere. A photo, a scan, or a scanned page
 * inside an ordinary PDF is read as a picture here too, and marked as such, so
 * the screen can ask the person to check the figures.
 */
import { readZip } from "./zip";

export type Line = { text: string; page: number | null; where: string };
export type FileText = { ok: true; name: string; kind: "pdf" | "word" | "sheet" | "text"; lines: Line[]; /** Read from a picture, so a letter or a figure may be wrong. `unsure` counts the words it doubted, `left` the scanned pages past the limit. */ picture?: { unsure: number; pages: number; left: number }; sheets?: { name: string; rows: string[][] }[]; pages: number | null } | { ok: false; name: string; needsPassword?: boolean; scanned?: boolean; error: string };

export const MAX_BYTES = 25_000_000;
export const ACCEPT = ".pdf,.docx,.xlsx,.csv,.tsv,.txt,.jpg,.jpeg,.png,.webp";
/** Reading a picture takes seconds a page, so a long scan is read in part and says so. */
export const MAX_PICTURES = 20;
export type Progress = (say: string) => void;
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
export const unxml = (s: string) => s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (m, e: string) => (e[0] === "#" ? String.fromCodePoint(Math.min(0x10ffff, e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) || 32) : ENT[e.toLowerCase()] ?? m));

/** Text items of one PDF page put back into lines: same height is the same line, left to right. */
export function toLines(items: { str: string; x: number; y: number; w: number; h: number }[]): string[] {
  const rows: { y: number; h: number; cells: typeof items }[] = [];
  for (const it of [...items].filter((i) => i.str.trim()).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.find((r) => Math.abs(r.y - it.y) <= Math.max(2, Math.min(r.h, it.h || 8) * 0.45));
    if (row) row.cells.push(it); else rows.push({ y: it.y, h: it.h || 8, cells: [it] });
  }
  return rows.map((r) => {
    let s = "", end: number | null = null;
    for (const c of r.cells.sort((a, b) => a.x - b.x)) {
      const gap: number = end === null ? 0 : c.x - end;
      // Two spaces mark a column, so a table row can be split again.
      s += (end === null ? "" : gap > (c.h || 8) * 1.6 ? "  " : gap > (c.h || 8) * 0.12 ? " " : "") + c.str; end = c.x + c.w;
    }
    return s.replace(/[ \t]+$/g, "");
  }).filter((s) => s.trim());
}

/* ── Pictures and scans: tesseract.js, served from /ocr on our own address (scripts/copy-ocr.mjs) ── */
type Ocr = { recognize: (c: HTMLCanvasElement, o: object, w: object) => Promise<{ data: { blocks: { paragraphs: { lines: { words: { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }[] }[] }[] }[] | null } }> };
let ocr: Promise<Ocr> | null = null;
function loadOcr(): Promise<Ocr> {
  ocr ??= import("tesseract.js").then(({ createWorker }) => createWorker("eng", 1, { workerPath: "/ocr/worker.min.js", corePath: "/ocr", langPath: "/ocr", workerBlobURL: false, gzip: true }) as unknown as Promise<Ocr>);
  ocr.catch(() => { ocr = null; }); return ocr;
}
/** PAN, TAN and GSTIN have a fixed run of letters and digits, so an O read where a digit must stand is a 0. Changed only when the whole number then fits. */
const SHAPES = ["LLLLLDDDDL", "LLLLDDDDDL", "DDLLLLLDDDDLXLX"], TO_D: Record<string, string> = { O: "0", Q: "0", D: "0", I: "1", L: "1", Z: "2", S: "5", G: "6", B: "8" }, TO_L: Record<string, string> = { "0": "O", "1": "I", "2": "Z", "5": "S", "6": "G", "8": "B" };
export function fixShapes(text: string): string {
  // A comma read as a full stop: 18.00.000.00 can only be 18,00,000.00.
  return text.replace(/(?<![\d.,])\d{1,3}(?:[.,]\d{2,3})+\.\d{2}(?![\d.,])/g, (t) => (/\..*\./.test(t) ? `${t.slice(0, -3).replace(/\./g, ",")}${t.slice(-3)}` : t)).replace(/(?<![A-Z0-9])[A-Z0-9]{10}(?![A-Z0-9])|(?<![A-Z0-9])[A-Z0-9]{15}(?![A-Z0-9])/g, (t) => {
    const fits = SHAPES.filter((x) => x.length === t.length).flatMap((shape) => { let swaps = 0, out = ""; for (let i = 0; i < t.length; i++) { const c = t[i], k = shape[i], ok = k === "X" || (k === "D" ? /\d/ : /[A-Z]/).test(c), n = ok ? c : k === "D" ? TO_D[c] : TO_L[c]; if (!n) return []; if (!ok) swaps++; out += n; } return swaps <= 2 ? [{ out, swaps }] : []; }).sort((a, b) => a.swaps - b.swaps);
    return fits.length && (fits.length === 1 || fits[0].swaps < fits[1].swaps) ? fits[0].out : t;
  });
}
async function readCanvas(c: HTMLCanvasElement): Promise<{ lines: string[]; unsure: number }> {
  const { data } = await (await loadOcr()).recognize(c, {}, { blocks: true, text: false });
  const found = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)), words = found.flatMap((l) => l.words).filter((w) => w.text.trim());
  // A page photographed at a slant: the slope of its own lines levels it, so that a figure stays on the row of its name.
  const mid = (w: (typeof words)[number]) => ({ x: (w.bbox.x0 + w.bbox.x1) / 2, y: (w.bbox.y0 + w.bbox.y1) / 2 }), slopes = found.flatMap((l) => { if (l.words.length < 3) return []; const a = mid(l.words[0]), b = mid(l.words[l.words.length - 1]); return b.x - a.x > 80 ? [(b.y - a.y) / (b.x - a.x)] : []; }).sort((a, b) => a - b), slope = slopes[Math.floor(slopes.length / 2)] ?? 0;
  // The ruled lines of a table are read as | and _; they are not words.
  const real = words.filter((w) => /[\p{L}\p{N}₹$€£%-]/u.test(w.text)).map((w) => ({ ...w, text: w.text.replace(/^[|\[\]{}_]+|[|\[\]{}_]+$/g, "") })).filter((w) => w.text);
  const tall = real.map((w) => w.bbox.y1 - w.bbox.y0).sort((a, b) => a - b)[Math.floor(real.length / 2)] ?? 10;
  // The bottom of a comma hangs below the line, so the middle of the word places it.
  return { lines: toLines(real.map((w) => ({ str: w.text, x: w.bbox.x0, y: -(mid(w).y - slope * mid(w).x), w: w.bbox.x1 - w.bbox.x0, h: tall }))).map(fixShapes), unsure: real.filter((w) => w.confidence < 60).length };
}
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };
async function readImage(name: string, file: File, say?: Progress): Promise<FileText> {
  let b: ImageBitmap; try { b = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { return { ok: false, name, error: "This picture could not be opened. Save it as JPG or PNG and try again." }; }
  const k = Math.min(3, Math.max(1, 2000 / b.width), 3400 / Math.max(b.width, b.height)), c = canvas(b.width * k, b.height * k), g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  say?.("Reading the picture");
  try { const r = await readCanvas(c); return r.lines.join("").length < 20 ? { ok: false, name, scanned: true, error: "No words could be made out in this picture. A straight, bright photo taken close up works best." } : { ok: true, name, kind: "text", lines: r.lines.map((text, k) => ({ text, page: 1, where: `line ${k + 1}` })), pages: 1, picture: { unsure: r.unsure, pages: 1, left: 0 } }; }
  catch { return { ok: false, name, scanned: true, error: "This picture could not be read here. Try the original file, or type in what matters." }; }
}

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
let pdfjs: Promise<PdfJs> | null = null;
function loadPdf(): Promise<PdfJs> {
  pdfjs ??= import("pdfjs-dist/legacy/build/pdf.mjs").then((m) => { m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString(); return m; });
  return pdfjs;
}

async function readPdf(name: string, bytes: Uint8Array, password?: string, say?: Progress): Promise<FileText> {
  const lib = await loadPdf();
  let doc;
  try { doc = await lib.getDocument({ data: bytes, password }).promise; }
  catch (e) {
    if ((e as { name?: string })?.name === "PasswordException") return { ok: false, name, needsPassword: true, error: password ? "That password did not open the file." : "This PDF is locked. Enter its password." };
    return { ok: false, name, error: "This PDF could not be opened. It may be damaged." };
  }
  const byPage: string[][] = [], pages = Math.min(doc.numPages, 400), scans: number[] = []; let unsure = 0, failed = "";
  for (let p = 1; p <= pages; p++) {
    const page = await doc.getPage(p), c = await page.getTextContent();
    const t = toLines(c.items.flatMap((i) => ("str" in i ? [{ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height }] : [])));
    // Fewer than twenty letters is a scanned page, whatever stamp or number a scanner added to it.
    byPage.push(t); if (t.join("").replace(/\s/g, "").length < 20) scans.push(p);
    page.cleanup();
  }
  const read = scans.slice(0, MAX_PICTURES);
  for (const [k, p] of read.entries()) {
    say?.(`Reading the picture of page ${p}${read.length > 1 ? `, ${k + 1} of ${read.length}` : ""}`);
    try {
      const page = await doc.getPage(p), v = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: Math.min(3, 2200 / v.width) }), c = canvas(vp.width, vp.height);
      await page.render({ canvas: c, viewport: vp }).promise; page.cleanup(); const r = await readCanvas(c); unsure += r.unsure; if (r.lines.length) byPage[p - 1] = r.lines;
    } catch { failed = "Some pages are pictures and could not be read here."; break; }
  }
  await doc.loadingTask.destroy();
  const lines: Line[] = byPage.flatMap((t, p) => t.map((text, k) => ({ text, page: p + 1, where: `page ${p + 1}, line ${k + 1}` })));
  if (lines.reduce((n, l) => n + l.text.length, 0) < 20) return { ok: false, name, scanned: true, error: failed || "No words could be made out in this file. A clearer scan, or the original from the portal, will read better." };
  return { ok: true, name, kind: "pdf", lines, pages, ...(read.length && !failed ? { picture: { unsure, pages: read.length, left: scans.length - read.length } } : {}) };
}

export function docxLines(xml: string): string[] {
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((m) => unxml(m[0].replace(/<w:tab\/>/g, "\t").replace(/<w:br[^>]*\/>/g, "\n").replace(/<[^>]+>/g, "")).trim()).filter(Boolean);
}

const colOf = (ref: string) => { let n = 0; for (const ch of ref.replace(/[^A-Z]/g, "")) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
/** Excel keeps a date as days since 1899-12-30, and a time as the part after the point: 46012.6 is an afternoon, not the next day. A time alone is under 1. */
export const excelDate = (n: number) => { const mins = Math.round((n - Math.floor(n)) * 1440), at = new Date(Date.UTC(1899, 11, 30) + (Math.floor(n) * 1440 + mins) * 60_000).toISOString(); return n < 1 ? at.slice(11, 16) : mins ? `${at.slice(0, 10)} ${at.slice(11, 16)}` : at.slice(0, 10); };

export function sheetRows(xml: string, shared: string[], dateStyles: ReadonlySet<number>): string[][] {
  const rows: string[][] = [];
  for (const r of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row: string[] = [];
    for (const c of (r[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const a = c[1], body = c[2] ?? "", at = colOf(/r="([A-Z]+)\d+"/.exec(a)?.[1] ?? ""), type = /\bt="(\w+)"/.exec(a)?.[1], v = /<v[^>]*>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let text = type === "inlineStr" ? unxml([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")) : type === "s" ? shared[Number(v)] ?? "" : v === undefined ? "" : unxml(v);
      if ((!type || type === "n") && text && dateStyles.has(Number(/\bs="(\d+)"/.exec(a)?.[1] ?? -1)) && ((Number(text) > 20_000 && Number(text) < 80_000) || (Number(text) >= 0 && Number(text) < 1))) text = excelDate(Number(text));
      if (at >= 0 && at < 500) row[at] = text.trim();
    }
    const n = Number(/\br="(\d+)"/.exec(r[1])?.[1]) || rows.length + 1;
    while (rows.length < n - 1 && rows.length < 60_000) rows.push([]);
    rows.push(Array.from(row, (x) => x ?? ""));
    if (rows.length >= 60_000) break;
  }
  return rows;
}

async function readXlsx(name: string, bytes: Uint8Array): Promise<FileText> {
  const z = await readZip(bytes, (n) => /^xl\/(workbook\.xml|sharedStrings\.xml|styles\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(n));
  const shared = [...(z.get("xl/sharedStrings.xml") ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => unxml([...m[1].replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")));
  const st = z.get("xl/styles.xml") ?? "", custom = new Set([...st.matchAll(/<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)].filter((m) => /[dyh]/i.test(m[2].replace(/"[^"]*"|\[[^\]]*\]/g, ""))).map((m) => Number(m[1])));
  const xfs = [...(/<cellXfs[\s\S]*?<\/cellXfs>/.exec(st)?.[0] ?? "").matchAll(/<xf\b[^>]*numFmtId="(\d+)"/g)].map((m) => Number(m[1])), dates = new Set(xfs.flatMap((f, i) => ((f >= 14 && f <= 22) || custom.has(f) ? [i] : [])));
  const rel = new Map([...(z.get("xl/_rels/workbook.xml.rels") ?? "").matchAll(/<Relationship\b[^>]*>/g)].map((m) => [/Id="([^"]+)"/.exec(m[0])?.[1] ?? "", (/Target="([^"]+)"/.exec(m[0])?.[1] ?? "").replace(/^\/?(xl\/)?/, "")]));
  const sheets = [...(z.get("xl/workbook.xml") ?? "").matchAll(/<sheet\b[^>]*>/g)].flatMap((m) => {
    const xml = z.get(`xl/${rel.get(/r:id="([^"]+)"/.exec(m[0])?.[1] ?? "") ?? ""}`);
    return xml ? [{ name: unxml(/name="([^"]*)"/.exec(m[0])?.[1] ?? "Sheet"), rows: sheetRows(xml, shared, dates) }] : [];
  });
  const lines = sheets.flatMap((s) => s.rows.flatMap((r, i) => { const t = r.filter(Boolean).join("  "); return t ? [{ text: t, page: null, where: `${s.name}, row ${i + 1}` }] : []; }));
  return lines.length ? { ok: true, name, kind: "sheet", lines, sheets, pages: null } : { ok: false, name, error: "No filled cells were found in this workbook." };
}

export function csvRows(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false; const d = text.split(/\r?\n/, 1)[0].includes("\t") ? "\t" : ",";
  for (let i = 0; i < text.length && rows.length < 60_000; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell) q = true;
    else if (c === d) { row.push(cell.trim()); cell = ""; }
    else if (c === "\n") { row.push(cell.trim()); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell.trim()); rows.push(row); }
  return rows;
}

export async function readFile(file: File, password?: string, say?: Progress): Promise<FileText> {
  const name = file.name, ext = name.toLowerCase().split(".").pop() ?? "";
  if (file.size > MAX_BYTES) return { ok: false, name, error: "This file is over 25 MB. Send the pages that matter." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    if (ext === "pdf" || String.fromCharCode(...bytes.subarray(0, 5)) === "%PDF-") return await readPdf(name, bytes, password, say);
    if (["jpg", "jpeg", "png", "webp"].includes(ext)) return await readImage(name, file, say);
    if (ext === "docx") {
      const z = await readZip(bytes, (n) => n === "word/document.xml"), xml = z.get("word/document.xml");
      const lines = xml ? docxLines(xml).flatMap((t) => t.split("\n")).filter((t) => t.trim()) : [];
      return lines.length ? { ok: true, name, kind: "word", lines: lines.map((text, i) => ({ text, page: null, where: `paragraph ${i + 1}` })), pages: null } : { ok: false, name, error: "No text was found in this Word file." };
    }
    if (ext === "xlsx") return await readXlsx(name, bytes);
    if (["csv", "tsv", "txt", "json"].includes(ext)) {
      const text = new TextDecoder().decode(bytes).replace(/^\uFEFF/, "");
      const lines = text.split(/\r?\n/).flatMap((t, i) => (t.trim() ? [{ text: t, page: null, where: `line ${i + 1}` }] : []));
      return { ok: true, name, kind: ext === "txt" || ext === "json" ? "text" : "sheet", lines, ...(ext === "txt" || ext === "json" ? {} : { sheets: [{ name, rows: csvRows(text) }] }), pages: null };
    }
  } catch { return { ok: false, name, error: "This file could not be opened. It may be damaged, or not the type its name says." }; }
  if (ext === "doc" || ext === "xls") return { ok: false, name, error: `Old .${ext} files cannot be read here. Open it and save it as .${ext}x.` };
  if (ext === "heic" || ext === "heif") return { ok: false, name, error: "This is an iPhone photo in HEIC. Save or send it as JPG, and it can be read." };
  return { ok: false, name, error: "Use a PDF, Word, Excel, CSV or text file, or a JPG or PNG picture." };
}

/**
 * READ A FILE IN THE BROWSER, KEEPING WHERE EACH LINE CAME FROM.
 *
 * PDF (locked ones too, once the password is given), Word, Excel, CSV and text.
 * The file is opened on the person's own computer; only what the page then does
 * with the text can send anything anywhere. A scan has no text in it and is said
 * to be a scan: nothing is guessed from a picture.
 */
import { readZip } from "./zip";

export type Line = { text: string; page: number | null; where: string };
export type FileText = { ok: true; name: string; kind: "pdf" | "word" | "sheet" | "text"; lines: Line[]; sheets?: { name: string; rows: string[][] }[]; pages: number | null } | { ok: false; name: string; needsPassword?: boolean; scanned?: boolean; error: string };

export const MAX_BYTES = 25_000_000;
export const ACCEPT = ".pdf,.docx,.xlsx,.csv,.tsv,.txt";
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

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
let pdfjs: Promise<PdfJs> | null = null;
function loadPdf(): Promise<PdfJs> {
  pdfjs ??= import("pdfjs-dist/legacy/build/pdf.mjs").then((m) => { m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString(); return m; });
  return pdfjs;
}

async function readPdf(name: string, bytes: Uint8Array, password?: string): Promise<FileText> {
  const lib = await loadPdf();
  let doc;
  try { doc = await lib.getDocument({ data: bytes, password }).promise; }
  catch (e) {
    if ((e as { name?: string })?.name === "PasswordException") return { ok: false, name, needsPassword: true, error: password ? "That password did not open the file." : "This PDF is locked. Enter its password." };
    return { ok: false, name, error: "This PDF could not be opened. It may be damaged." };
  }
  const lines: Line[] = [], pages = Math.min(doc.numPages, 400);
  for (let p = 1; p <= pages; p++) {
    const page = await doc.getPage(p), c = await page.getTextContent();
    const items = c.items.flatMap((i) => ("str" in i ? [{ str: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height }] : []));
    toLines(items).forEach((text, k) => lines.push({ text, page: p, where: `page ${p}, line ${k + 1}` }));
    page.cleanup();
  }
  await doc.loadingTask.destroy();
  if (lines.reduce((n, l) => n + l.text.length, 0) < 20) return { ok: false, name, scanned: true, error: "This PDF is a scan, a picture of a page, so there is no text to read. Download the original from the portal, or type in what matters." };
  return { ok: true, name, kind: "pdf", lines, pages };
}

export function docxLines(xml: string): string[] {
  return [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((m) => unxml(m[0].replace(/<w:tab\/>/g, "\t").replace(/<w:br[^>]*\/>/g, "\n").replace(/<[^>]+>/g, "")).trim()).filter(Boolean);
}

const colOf = (ref: string) => { let n = 0; for (const ch of ref.replace(/[^A-Z]/g, "")) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
/** Excel keeps a date as days since 1899-12-30. */
export const excelDate = (n: number) => new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86_400_000).toISOString().slice(0, 10);

export function sheetRows(xml: string, shared: string[], dateStyles: ReadonlySet<number>): string[][] {
  const rows: string[][] = [];
  for (const r of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const row: string[] = [];
    for (const c of (r[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const a = c[1], body = c[2] ?? "", at = colOf(/r="([A-Z]+)\d+"/.exec(a)?.[1] ?? ""), type = /\bt="(\w+)"/.exec(a)?.[1], v = /<v[^>]*>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let text = type === "inlineStr" ? unxml([...body.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join("")) : type === "s" ? shared[Number(v)] ?? "" : v === undefined ? "" : unxml(v);
      if (!type && text && dateStyles.has(Number(/\bs="(\d+)"/.exec(a)?.[1] ?? -1)) && Number(text) > 20_000 && Number(text) < 80_000) text = excelDate(Number(text));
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
  const st = z.get("xl/styles.xml") ?? "", custom = new Set([...st.matchAll(/<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]*)"/g)].filter((m) => /[dy]/i.test(m[2].replace(/"[^"]*"|\[[^\]]*\]/g, ""))).map((m) => Number(m[1])));
  const xfs = [...(/<cellXfs[\s\S]*?<\/cellXfs>/.exec(st)?.[0] ?? "").matchAll(/<xf\b[^>]*numFmtId="(\d+)"/g)].map((m) => Number(m[1])), dates = new Set(xfs.flatMap((f, i) => ((f >= 14 && f <= 17) || f === 22 || custom.has(f) ? [i] : [])));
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

export async function readFile(file: File, password?: string): Promise<FileText> {
  const name = file.name, ext = name.toLowerCase().split(".").pop() ?? "";
  if (file.size > MAX_BYTES) return { ok: false, name, error: "This file is over 25 MB. Send the pages that matter." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    if (ext === "pdf" || String.fromCharCode(...bytes.subarray(0, 5)) === "%PDF-") return await readPdf(name, bytes, password);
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
  return { ok: false, name, error: "Use a PDF, Word, Excel, CSV or text file." };
}

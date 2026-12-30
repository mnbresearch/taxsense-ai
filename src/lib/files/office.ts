/** Word and Excel files, written from scratch: plain, editable, and the same in every reader. */
import { writeZip } from "./zip";

const x = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

/** A letter as a Word file. A line in CAPITALS or starting "Subject:" is bold; what is still in [BRACKETS] is highlighted so it cannot be missed. */
export function letterDocx(text: string): Uint8Array {
  const run = (t: string, bold: boolean, mark: boolean) => `<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>${bold ? "<w:b/>" : ""}<w:sz w:val="24"/>${mark ? '<w:highlight w:val="yellow"/>' : ""}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
  const body = text.split(/\r?\n/).map((line) => {
    const indent = /^ */.exec(line)![0].length, t = line.trim(), bold = /^Subject:/.test(t) || (/^[A-Z][A-Z ,.()/&0-9-]{5,}:?$/.test(t) && !t.startsWith("["));
    const runs = t.split(/(\[[^\]]{2,}\])/).filter(Boolean).map((p) => run(p, bold, /^\[[A-Z]/.test(p))).join("");
    return `<w:p><w:pPr><w:spacing w:after="${t ? 80 : 0}" w:line="276" w:lineRule="auto"/>${indent ? `<w:ind w:left="${indent * 110}"/>` : ""}${indent || !t || bold ? "" : '<w:jc w:val="both"/>'}</w:pPr>${runs}</w:p>`;
  }).join("");
  return writeZip([
    { name: "[Content_Types].xml", text: `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>` },
    { name: "_rels/.rels", text: `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>` },
    { name: "word/document.xml", text: `${HEAD}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>` },
  ]);
}

/** `f` is a formula without its equals sign; `v` is the answer the engine worked out, so the file is right before Excel recalculates it. */
export type Cell = null | string | number | { f: string; v: number; style?: Style } | { v: string | number; style?: Style };
export type Style = "head" | "input" | "bold" | "note" | "title" | "pct" | "check";
export type Sheet = { name: string; widths: number[]; rows: Cell[][]; freeze?: number };
const STYLES: Record<Style | "plain" | "money" | "boldmoney", number> = { plain: 0, money: 1, head: 2, input: 3, bold: 4, note: 5, title: 6, pct: 7, boldmoney: 8, check: 9 };
export const colName = (i: number): string => (i >= 26 ? colName(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));

export function workbook(sheets: Sheet[]): Uint8Array {
  const cell = (c: Cell, r: number, k: number): string => {
    if (c === null || c === "") return "";
    const o: { v: string | number; f?: string; style?: Style } = typeof c === "object" ? c : { v: c }, ref = `${colName(k)}${r + 1}`, st = o.style, num = typeof o.v === "number";
    const s = st === "bold" && num ? STYLES.boldmoney : st ? STYLES[st] : num ? STYLES.money : STYLES.plain;
    if (o.f !== undefined) return `<c r="${ref}" s="${s}"><f>${x(o.f)}</f>${Number.isNaN(o.v) ? "" : `<v>${o.v}</v>`}</c>`;
    return num ? `<c r="${ref}" s="${s}"><v>${o.v}</v></c>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${x(String(o.v))}</t></is></c>`;
  };
  const xml = (s: Sheet) => `${HEAD}<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${s.freeze ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${s.freeze}" topLeftCell="A${s.freeze + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : ""}<cols>${s.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${s.rows.map((r, i) => `<row r="${i + 1}">${r.map((c, k) => cell(c, i, k)).join("")}</row>`).join("")}</sheetData></worksheet>`;
  const font = (extra: string) => `<font>${extra}<sz val="11"/><name val="Calibri"/></font>`, fill = (c: string) => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/><bgColor indexed="64"/></patternFill></fill>`;
  const xf = (n: number, f: number, l: number, wrap = false) => `<xf numFmtId="${n}" fontId="${f}" fillId="${l}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"${wrap ? ' applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>' : "/>"}`;
  // Lakhs and crores grouping, as an Indian reader expects it.
  const inr = '[&gt;=10000000]##\\,##\\,##\\,##0;[&gt;=100000]##\\,##\\,##0;##,##0';
  return writeZip([
    { name: "[Content_Types].xml", text: `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
    { name: "_rels/.rels", text: `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: "xl/workbook.xml", text: `${HEAD}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>` },
    { name: "xl/_rels/workbook.xml.rels", text: `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: "xl/styles.xml", text: `${HEAD}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="${inr}"/></numFmts><fonts count="5">${font("")}${font("<b/>")}${font('<i/><color rgb="FF6B6B6B"/>')}<font><b/><sz val="16"/><name val="Calibri"/></font>${font('<color rgb="FF1D4ED8"/>')}</fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill("FFE7E5E4")}${fill("FFFFF7D6")}${fill("FFE8F5E9")}</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="10">${xf(0, 0, 0, true)}${xf(164, 0, 0)}${xf(0, 1, 2, true)}${xf(164, 4, 3)}${xf(0, 1, 0, true)}${xf(0, 2, 0, true)}${xf(0, 3, 0)}${xf(10, 0, 0)}${xf(164, 1, 0)}${xf(0, 1, 4)}</cellXfs></styleSheet>` },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, text: xml(s) })),
  ]);
}

export function download(name: string, bytes: Uint8Array, type: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type })), a = document.createElement("a");
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document", XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

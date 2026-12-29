/*
  IS THIS TAX NUMBER REAL? The digits check themselves.

  Most countries build a check digit into a VAT or business number, so a typing
  mistake or a made-up number can be caught with no lookup. A number that passes
  is well formed. Whether it belongs to your customer and is still registered is
  a question for the official register, which each result links.
*/
export interface TaxNumberResult { cc: string; name: string; number: string; ok: boolean; /** The check digit was worked out, not only the shape. */ checked: boolean; say: string; register: string | null }
type Rule = { cc: string; name: string; shape: RegExp; example: string; /** null: this kind of number has no check digit we work out */ check?: (n: string) => boolean | null; register?: string };
const D = (s: string) => [...s].map(Number);
const sum = (s: string, w: number[]) => w.reduce((t, x, i) => t + x * Number(s[i]), 0);
const mod = (s: string, m: number) => { let r = 0; for (const c of s) r = (r * 10 + Number(c)) % m; return r; };
const luhn = (s: string) => D(s).reverse().reduce((t, d, i) => t + (i % 2 ? (d * 2 > 9 ? d * 2 - 9 : d * 2) : d), 0) % 10 === 0;
/** ISO 7064, mod 11,10 */
const iso1110 = (s: string) => { let p = 10; for (const d of D(s.slice(0, -1))) { let x = (d + p) % 10; if (x === 0) x = 10; p = (x * 2) % 11; } return (11 - p) % 10 === Number(s.at(-1)); };
/** Letters as 10 to 35, then mod 97. */
const alnum97 = (s: string) => mod([...s].map((c) => (/\d/.test(c) ? c : String(c.charCodeAt(0) - 55))).join(""), 97);
const B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const gstin = (s: string) => { let t = 0; for (let i = 0; i < 14; i++) { const p = B36.indexOf(s[i]!) * (i % 2 ? 2 : 1); t += Math.floor(p / 36) + (p % 36); } return B36[(36 - (t % 36)) % 36] === s[14]; };
const spain = (s: string) => {
  const L = "TRWAGMYFPDXBNJZSQVHLCKE";
  if (/^[\dXYZKLM]/.test(s)) { const n = s.replace(/^X/, "0").replace(/^Y/, "1").replace(/^Z/, "2").replace(/^[KLM]/, ""); return L[Number(n.slice(0, -1)) % 23] === n.at(-1); }
  const m = s.slice(1, 8); let t = 0; D(m).forEach((d, i) => { if (i % 2) t += d; else { const x = d * 2; t += Math.floor(x / 10) + (x % 10); } });
  const c = (10 - (t % 10)) % 10, last = s[8]!; return last === String(c) || last === "JABCDEFGHI"[c];
};
const ireland = (s: string) => {
  if (/^\d[A-Z+*]/.test(s)) s = `0${s.slice(2, 7)}${s[0]}${s[7]}`;
  const extra = s[8] ? (s[8] === "W" ? 0 : s.charCodeAt(8) - 64) * 9 : 0;
  return "WABCDEFGHIJKLMNOPQRSTUV"[(sum(s, [8, 7, 6, 5, 4, 3, 2]) + extra) % 23] === s[7];
};
const EU = "https://ec.europa.eu/taxation_customs/vies/";
const RULES: Rule[] = [
  { cc: "AT", name: "UID", shape: /^U\d{8}$/, example: "ATU13585627", check: (n) => { const d = D(n.slice(1)); let t = 4; for (let i = 0; i < 7; i++) { const x = d[i]! * (i % 2 ? 2 : 1); t += Math.floor(x / 10) + (x % 10); } return (10 - (t % 10)) % 10 === d[7]; }, register: EU },
  { cc: "BE", name: "BTW / TVA", shape: /^[01]\d{9}$/, example: "BE0428759497", check: (n) => (Number(n.slice(0, 8)) + Number(n.slice(8))) % 97 === 0, register: EU },
  { cc: "BG", name: "DDS", shape: /^\d{9,10}$/, example: "BG175074752", check: (n) => { if (n.length === 10) return null; let c = sum(n, [1, 2, 3, 4, 5, 6, 7, 8]) % 11; if (c === 10) c = sum(n, [3, 4, 5, 6, 7, 8, 9, 10]) % 11 % 10; return c === Number(n[8]); }, register: EU },
  { cc: "HR", name: "OIB", shape: /^\d{11}$/, example: "HR33392005961", check: iso1110, register: EU },
  { cc: "CY", name: "FPA", shape: /^\d{8}[A-Z]$/, example: "CY10259033P", check: (n) => { const t: Record<string, number> = { 0: 1, 1: 0, 2: 5, 3: 7, 4: 9, 5: 13, 6: 15, 7: 17, 8: 19, 9: 21 }; let s = 0; for (let i = 0; i < 8; i++) s += i % 2 ? Number(n[i]) : t[n[i]!]!; return String.fromCharCode(65 + (s % 26)) === n[8]; }, register: EU },
  { cc: "CZ", name: "DIČ", shape: /^\d{8,10}$/, example: "CZ25123891", check: (n) => { if (n.length !== 8) return null; if (n[0] === "9") return false; const c = (11 - (sum(n, [8, 7, 6, 5, 4, 3, 2]) % 11)) % 11; return (c === 10 ? 0 : c === 0 ? 1 : c) === Number(n[7]) || (c === 0 && n[7] === "1"); }, register: EU },
  { cc: "DK", name: "CVR", shape: /^[1-9]\d{7}$/, example: "DK13585628", check: (n) => sum(n, [2, 7, 6, 5, 4, 3, 2, 1]) % 11 === 0, register: EU },
  { cc: "EE", name: "KMKR", shape: /^\d{9}$/, example: "EE100931558", check: (n) => sum(n, [3, 7, 1, 3, 7, 1, 3, 7, 1]) % 10 === 0, register: EU },
  { cc: "FI", name: "ALV nro", shape: /^\d{8}$/, example: "FI20774740", check: (n) => sum(n, [7, 9, 10, 5, 8, 4, 2, 1]) % 11 === 0, register: EU },
  { cc: "FR", name: "TVA", shape: /^[0-9A-HJ-NP-Z]{2}\d{9}$/, example: "FR40303265045", check: (n) => (n.slice(2, 5) !== "000" && !luhn(n.slice(2)) ? false : !/^\d\d/.test(n) ? null : Number(n.slice(0, 2)) === (12 + 3 * (Number(n.slice(2)) % 97)) % 97), register: EU },
  { cc: "DE", name: "USt-IdNr.", shape: /^[1-9]\d{8}$/, example: "DE136695976", check: iso1110, register: EU },
  { cc: "GR", name: "AFM", shape: /^\d{9}$/, example: "EL094259216", check: (n) => (sum(n, [256, 128, 64, 32, 16, 8, 4, 2]) % 11) % 10 === Number(n[8]), register: EU },
  { cc: "HU", name: "Közösségi adószám", shape: /^\d{8}$/, example: "HU12892312", check: (n) => sum(n, [9, 7, 3, 1, 9, 7, 3, 1]) % 10 === 0, register: EU },
  { cc: "IE", name: "VAT", shape: /^(?:\d{7}[A-W][A-IW]?|\d[A-Z+*]\d{5}[A-W])$/, example: "IE6433435F", check: ireland, register: EU },
  { cc: "IT", name: "Partita IVA", shape: /^\d{11}$/, example: "IT00743110157", check: (n) => { const p = Number(n.slice(7, 10)); return luhn(n) && ((p >= 1 && p <= 100) || [120, 121, 888, 999].includes(p)) && !n.startsWith("0000000"); }, register: EU },
  { cc: "LV", name: "PVN", shape: /^\d{11}$/, example: "LV40003521600", check: (n) => { if (n[0]! <= "3") return null; const c = 3 - (sum(n, [9, 1, 4, 8, 3, 10, 2, 5, 7, 6]) % 11); return (c < -1 ? c + 11 : c) === Number(n[10]); }, register: EU },
  { cc: "LT", name: "PVM kodas", shape: /^(?:\d{9}|\d{12})$/, example: "LT119511515", check: (n) => { const m = n.length - 1; let t = 0; for (let i = 0; i < m; i++) t += Number(n[i]) * (1 + (i % 9)); let c = t % 11; if (c === 10) { t = 0; for (let i = 0; i < m; i++) t += Number(n[i]) * (1 + ((i + 2) % 9)); c = (t % 11) % 10; } return n[m - 1] === "1" && c === Number(n[m]); }, register: EU },
  { cc: "LU", name: "TVA", shape: /^\d{8}$/, example: "LU15027442", check: (n) => Number(n.slice(0, 6)) % 89 === Number(n.slice(6)), register: EU },
  { cc: "MT", name: "VAT", shape: /^[1-9]\d{7}$/, example: "MT11679112", check: (n) => sum(n, [3, 4, 6, 7, 8, 9, 10, 1]) % 37 === 0, register: EU },
  { cc: "NL", name: "Btw-id", shape: /^\d{9}B\d{2}$/, example: "NL004495445B01", check: (n) => { const c = sum(n, [9, 8, 7, 6, 5, 4, 3, 2]) % 11; return c === Number(n[8]) || alnum97(`NL${n}`) === 1; }, register: EU },
  { cc: "PL", name: "NIP", shape: /^\d{10}$/, example: "PL8567346215", check: (n) => sum(n, [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11 === Number(n[9]), register: EU },
  { cc: "PT", name: "NIF", shape: /^[1-9]\d{8}$/, example: "PT501964843", check: (n) => { const c = 11 - (sum(n, [9, 8, 7, 6, 5, 4, 3, 2]) % 11); return (c > 9 ? 0 : c) === Number(n[8]); }, register: EU },
  { cc: "RO", name: "CIF", shape: /^[1-9]\d{1,9}$/, example: "RO18547290", check: (n) => { const p = n.padStart(10, "0"); return ((sum(p, [7, 5, 3, 2, 1, 7, 5, 3, 2]) * 10) % 11) % 10 === Number(p[9]); }, register: EU },
  { cc: "SK", name: "IČ DPH", shape: /^[1-9]\d{9}$/, example: "SK2022749619", check: (n) => mod(n, 11) === 0, register: EU },
  { cc: "SI", name: "ID za DDV", shape: /^[1-9]\d{7}$/, example: "SI50223054", check: (n) => { const c = 11 - (sum(n, [8, 7, 6, 5, 4, 3, 2]) % 11); return c !== 11 && (c === 10 ? 0 : c) === Number(n[7]); }, register: EU },
  { cc: "ES", name: "NIF", shape: /^(?:[A-HJ-NP-SUVW]\d{7}[0-9A-J]|[0-9XYZKLM]\d{7}[A-Z])$/, example: "ESB58378431", check: spain, register: EU },
  { cc: "SE", name: "Momsnr", shape: /^\d{10}01$/, example: "SE556188840401", check: (n) => luhn(n.slice(0, 10)), register: EU },
  { cc: "GB", name: "VAT", shape: /^(?:\d{9}|\d{12}|GD[0-4]\d{2}|HA[5-9]\d{2})$/, example: "GB980780684", check: (n) => { if (!/^\d/.test(n)) return null; const r = (sum(n, [8, 7, 6, 5, 4, 3, 2]) + Number(n.slice(7, 9))) % 97; return r === 0 || (Number(n.slice(0, 3)) >= 100 && (r === 42 || r === 55)); }, register: "https://www.gov.uk/check-uk-vat-number" },
  { cc: "CH", name: "UID / MWST", shape: /^E?\d{9}(?:MWST|TVA|IVA)?$/, example: "CHE100155212", check: (x) => { const n = x.replace(/\D/g, ""); const c = (11 - (sum(n, [5, 4, 3, 2, 7, 6, 5, 4]) % 11)) % 11; return c !== 10 && c === Number(n[8]); }, register: "https://www.uid.admin.ch" },
  { cc: "NO", name: "Organisasjonsnummer", shape: /^\d{9}(?:MVA)?$/, example: "NO988077917", check: (x) => { const n = x.slice(0, 9), c = (11 - (sum(n, [3, 2, 7, 6, 5, 4, 3, 2]) % 11)) % 11; return c !== 10 && c === Number(n[8]); }, register: "https://www.brreg.no" },
  { cc: "IN", name: "GSTIN", shape: /^(?:0[1-9]|[12]\d|3[0-8]|97|99)[A-Z]{3}[ABCFGHJKLPT][A-Z]\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, example: "27AAPFU0939F1ZV", check: gstin, register: "https://services.gst.gov.in/services/searchtp" },
  { cc: "AU", name: "ABN", shape: /^\d{11}$/, example: "51824753556", check: (n) => sum(`${Number(n[0]) - 1}${n.slice(1)}`.replace("-1", "9"), [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19]) % 89 === 0 && n[0] !== "0", register: "https://abr.business.gov.au" },
  { cc: "NZ", name: "IRD / GST number", shape: /^\d{8,9}$/, example: "49091850", check: (x) => { const n = x.padStart(9, "0"), v = Number(n); if (v < 10_000_000 || v > 150_000_000) return false; const t = (w: number[]) => (11 - (sum(n, w) % 11)) % 11; let c = t([3, 2, 7, 6, 5, 4, 3, 2]); if (c === 10) c = t([7, 4, 3, 2, 5, 2, 7, 6]); return c !== 10 && c === Number(n[8]); } },
  { cc: "CA", name: "Business number", shape: /^\d{9}(?:R[TCPRZ]\d{4})?$/, example: "123456782RT0001", check: (n) => luhn(n.slice(0, 9)), register: "https://www.canada.ca/en/revenue-agency/services/e-services/digital-services-businesses/confirming-a-gst-hst-account-number.html" },
  { cc: "AE", name: "TRN", shape: /^100\d{12}$/, example: "100123456700003", register: "https://tax.gov.ae" },
  { cc: "SA", name: "VAT number", shape: /^3\d{13}3$/, example: "300000000000003", register: "https://zatca.gov.sa" },
  { cc: "SG", name: "GST registration number", shape: /^(?:M[2-9A-Z]\d{7}[A-Z]|\d{8,9}[A-Z]|[A-Z]\d{2}[A-Z]{2}\d{4}[A-Z])$/, example: "M90312345A", register: "https://www.iras.gov.sg" },
  { cc: "ZA", name: "VAT number", shape: /^4\d{9}$/, example: "4012345678", register: "https://www.sars.gov.za" },
  { cc: "BR", name: "CNPJ", shape: /^\d{14}$/, example: "11222333000181", check: (n) => { const c = (k: number, w: number[]) => { const r = sum(n.slice(0, k), w) % 11; return r < 2 ? 0 : 11 - r; }; const a = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]; return c(12, a) === Number(n[12]) && c(13, [6, ...a]) === Number(n[13]); } },
  { cc: "AR", name: "CUIT", shape: /^(?:2[03467]|3[034]|5[015])\d{9}$/, example: "20267565393", check: (n) => { const c = (11 - (sum(n, [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]) % 11)) % 11; return (c === 10 ? 9 : c) === Number(n[10]); } },
  { cc: "CL", name: "RUT", shape: /^\d{7,8}[0-9K]$/, example: "760864285", check: (n) => { let t = 0, w = 2; for (const d of D(n.slice(0, -1)).reverse()) { t += d * w; w = w === 7 ? 2 : w + 1; } const c = 11 - (t % 11); return (c === 11 ? "0" : c === 10 ? "K" : String(c)) === n.at(-1); } },
  { cc: "MX", name: "RFC", shape: /^[A-ZÑ&]{3,4}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[0-9A-Z]{3}$/, example: "GODE561231GR8" },
  { cc: "JP", name: "Corporate number", shape: /^T?[1-9]\d{12}$/, example: "5835678256246", check: (x) => { const n = x.replace("T", ""); let t = 0; D(n.slice(1)).reverse().forEach((d, i) => { t += d * (i % 2 ? 2 : 1); }); return 9 - (t % 9) === Number(n[0]); } },
  { cc: "KR", name: "Business registration number", shape: /^\d{10}$/, example: "1248100998", check: (n) => { const t = sum(n, [1, 3, 7, 1, 3, 7, 1, 3, 5]) + Math.floor((Number(n[8]) * 5) / 10); return (10 - (t % 10)) % 10 === Number(n[9]); } },
  { cc: "TR", name: "VKN", shape: /^\d{10}$/, example: "4540536920", check: (n) => { let t = 0; for (let i = 0; i < 9; i++) { const a = (Number(n[i]) + 9 - i) % 10; if (a) { const b = (a * 2 ** (9 - i)) % 9; t += b || 9; } } return (10 - (t % 10)) % 10 === Number(n[9]); } },
];
export const TAX_NUMBER_COUNTRIES: readonly { cc: string; name: string; example: string; checks: boolean }[] = RULES.map((r) => ({ cc: r.cc, name: r.name, example: r.example, checks: !!r.check }));
/** A prefix is used to find the country when none is given: "DE136695976", "EL094259216", "XI980780684". */
export function checkTaxNumber(raw: string, cc?: string | null): TaxNumberResult | null {
  let n = String(raw ?? "").toUpperCase().replace(/[\s.\-/_]/g, "").slice(0, 24);
  const pre = n.slice(0, 2) === "EL" ? "GR" : n.slice(0, 2) === "XI" ? "GB" : n.slice(0, 2);
  let want = cc ? cc.toUpperCase() : null;
  if (!want) want = RULES.some((r) => r.cc === pre) && !/^[A-Z]{4}/.test(n) ? pre : gstinShape(n) ? "IN" : null;
  const r = RULES.find((x) => x.cc === want);
  if (!r) return null;
  if (pre === r.cc && !r.shape.test(n)) n = n.slice(2);
  const name = r.name, reg = r.register ?? null;
  if (!r.shape.test(n)) return { cc: r.cc, name, number: n, ok: false, checked: false, say: `This does not have the shape of a ${name}. One looks like ${r.example}.`, register: reg };
  const fits = r.check ? r.check(n) : null;
  if (fits === false) return { cc: r.cc, name, number: n, ok: false, checked: true, say: "The check digit does not fit, so at least one character is wrong.", register: reg };
  return { cc: r.cc, name, number: n, ok: true, checked: fits === true, say: fits ? `Well formed, and the check digit fits.${reg ? " Look it up in the register to see whose it is." : ""}` : `It has the right shape. This kind of number has no check digit we work out.${reg ? " Look it up in the register." : ""}`, register: reg };
}
const gstinShape = (n: string) => /^\d{2}[A-Z]{5}\d{4}[A-Z]/.test(n);

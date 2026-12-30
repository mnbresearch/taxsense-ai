/* One door to worldwide tax. */
import { COUNTRY_TAX, findTaxCountry, taxOf, vatText } from "./rates";
import { E_INVOICES, eInvoiceFor } from "./e-invoice";
import { NEXUS_RULES } from "./us-sales-tax";
import { TAX_NUMBER_COUNTRIES, checkTaxNumber } from "./tax-number";
import { PERSONAL_COUNTRIES } from "./personal";
export * from "./rates";
export * from "./e-invoice";
export * from "./us-sales-tax";
export * from "./tax-number";
export * from "./personal";

export const TAX_COUNTS = { countries: COUNTRY_TAX.length, personal: PERSONAL_COUNTRIES.length, numbers: TAX_NUMBER_COUNTRIES.length, eInvoice: E_INVOICES.length, usStates: NEXUS_RULES.length } as const;

const EU = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE".split(" "));
const THE = new Set(["GB", "US", "AE", "NL", "PH", "BS", "DO", "IM", "KY"]);
const said = (cc: string, name: string) => (THE.has(cc) ? `the ${name}` : name);
export interface SaleInput { from: string; to: string; what: "goods" | "services"; buyer: "business" | "consumer"; /** The buyer's tax number, if they gave one. */ taxNumber?: string }
export interface SaleAnswer { headline: string; points: { title: string; say: string; basis?: string }[]; invoiceNote: string | null; check: string[] }
/**
 * Selling into another country: who accounts for its VAT, and what the invoice
 * should say. The general rule for each pairing. Digital services, events,
 * property, transport, excise goods and marketplaces have rules of their own,
 * and the answer says so.
 */
export function sellingInto(i: SaleInput): SaleAnswer | { error: string } {
  const a = findTaxCountry(i.from), b = findTaxCountry(i.to);
  if (!a || !b) return { error: "Name both countries." };
  if (a.cc === b.cc) return { error: "That is a sale at home. Charge your own country's tax." };
  const A = said(a.cc, a.name), B = said(b.cc, b.name), Bcap = B[0]!.toUpperCase() + B.slice(1);
  const points: SaleAnswer["points"] = [], check: string[] = [];
  const eu = EU.has(a.cc) && EU.has(b.cc), biz = i.buyer === "business", number = i.taxNumber ? checkTaxNumber(i.taxNumber, b.cc) : null;
  let headline: string, invoiceNote: string | null = null;
  if (number) points.push({ title: number.ok ? "Their tax number is well formed" : "Their tax number is wrong", say: number.say });
  if (b.cc === "US") {
    headline = "No VAT in the United States. Check each state's sales tax line";
    points.push({ title: "Your side", say: `An export of ${i.what} is normally outside ${A}'s own tax, or taxed at 0%. Keep proof of where the buyer is.` }, { title: "Their side", say: "A state can make you collect its sales tax once your sales there pass a line, most often $100,000 a year. Services are often not taxed; goods and some software are." });
    check.push("US sales tax");
  } else if (b.vat.none) {
    headline = `${Bcap} has no VAT to charge`;
    points.push({ title: "Your side", say: `Normally outside ${A}'s own tax, or taxed at 0%, as an export. Keep proof.` });
  } else if (i.what === "services" && biz) {
    headline = `Charge no VAT. Your customer accounts for ${B}'s ${vatText(b)}`;
    points.push({ title: "Reverse charge", say: `For most services between businesses the place of supply is where the customer is, and the customer declares the tax there.${eu ? " Report the sale in your EC sales list." : ""}`, ...(eu ? { basis: "Directive 2006/112/EC, arts. 44 and 196" } : {}) });
    if (eu && !number) points.push({ title: "Ask for their VAT number", say: "Without a valid one, treat the customer as a consumer." });
    invoiceNote = eu ? "Reverse charge: VAT to be accounted for by the recipient, Article 196 of Directive 2006/112/EC." : "Export of services. Any VAT or GST in the customer's country is to be accounted for by the customer.";
    check.push(`${B}'s own rule on services from abroad`);
  } else if (i.what === "goods" && biz) {
    headline = eu ? "0% as a sale within the EU, if they have a VAT number" : `Export at 0%. The importer pays ${B}'s ${vatText(b)} at the border`;
    points.push(eu ? { title: "Conditions", say: "The buyer gave you a valid VAT number, the goods left your country, you can prove it, and you report the sale.", basis: "Directive 2006/112/EC, art. 138" } : { title: "Agree who imports", say: "The Incoterm in the contract decides. Under DDP it is you, and you may need to register there." });
    invoiceNote = eu ? "Exempt intra-Community supply, Article 138 of Directive 2006/112/EC." : "Export of goods, zero-rated.";
  } else {
    headline = `You may have to charge ${B}'s ${vatText(b)} yourself`;
    points.push(eu ? { title: "The €10,000 line", say: "Goods and digital services to consumers across the EU carry the buyer's VAT once such sales pass €10,000 a year in all. One registration, the One Stop Shop, covers every EU country.", basis: "Directive 2006/112/EC, arts. 33, 58 and 59c" } : EU.has(b.cc) ? { title: "Selling into the EU", say: "Digital services to consumers carry the buyer's VAT from the first sale. For goods up to €150 the Import One Stop Shop lets you charge it at checkout." } : { title: "Registration", say: `Many countries make a foreign seller register to sell digital services to consumers, some from the first sale. Check ${B}'s line before you start.` });
    check.push(`Whether ${B} makes foreign sellers register`);
  }
  if (a.cc === "IN") {
    points.push({ title: "Your side, in India", say: "An export is zero-rated. File a letter of undertaking (Form RFD-11) before the first invoice, or you pay IGST and claim it back. Keep proof that the money came in foreign currency.", basis: "IGST Act, 2017, s.16; CGST Rules, 2017, rules 46 and 96A" });
    invoiceNote = "Supply meant for export under letter of undertaking without payment of integrated tax.";
  }
  const e = eInvoiceFor(b.cc);
  if (e?.status === "now" && biz) points.push({ title: `Electronic invoices are the rule in ${B}`, say: `${e.who} This binds sellers established there. A foreign seller is usually outside it, but your customer may still ask for one.` });
  if (/^\d/.test(b.withheld.nonResident) && !/^0 \/ 0 \/ 0$/.test(b.withheld.nonResident) && biz && i.what === "services") points.push({ title: "They may hold back tax from what they pay you", say: `${Bcap} withholds on some payments abroad: ${b.withheld.nonResident} (dividends / interest / royalties, %). A tax treaty often lowers it. Send a residence certificate before the first invoice.` });
  check.push("Digital services, events, property, transport and marketplaces have rules of their own");
  return { headline, points, invoiceNote, check };
}
/** Everything held on one country, for a page, an agent or an API. */
export function countryTaxCard(cc: string) {
  const c = taxOf(cc);
  if (!c) return null;
  return { ...c, eu: EU.has(cc), eInvoice: eInvoiceFor(cc), taxNumber: TAX_NUMBER_COUNTRIES.find((t) => t.cc === cc) ?? null, personalCalculator: PERSONAL_COUNTRIES.some((p) => p.cc === cc) };
}

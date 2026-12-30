/*
  WHERE AN INVOICE BETWEEN BUSINESSES HAS TO BE ELECTRONIC, and from when.

  "now": the duty is in force for some or all businesses. "soon": a law or a
  published plan with a date. "no": nothing for sales between businesses; the
  public sector may still ask. Read from three trackers in December 2026. They
  disagree on some dates, and `check` says where. These rules move every month.
*/
export type EStatus = "now" | "soon" | "no";
export interface EInvoice { cc: string; status: EStatus; who: string; system: string; check?: string }
export const E_INVOICE_SOURCES = ["https://besitec.com/e-invoicing-mandates-by-country/", "https://invoiceforever.com/e-invoicing", "https://sovos.com/taxapedia/regulations/"] as const;
const R = `AE|soon|Businesses with revenue of AED 50 million or more from 1 January 2027, everybody else from 1 July 2027, government from 1 October 2027. Voluntary since 1 July 2026.|Peppol PINT AE through an accredited provider|
AR|now|All taxpayers, authorised by the tax agency in real time.|ARCA electronic authorisation (CAE)|
AT|no|Only for sales to the federal government, since 2014.|ebInterface, Peppol|
AU|no|No duty between businesses. Federal agencies are moving to Peppol.|Peppol PINT A-NZ|
BE|now|Businesses established in Belgium, since 1 January 2026. Reporting is planned from 2028.|Peppol BIS Billing 3.0|
BG|soon|A draft law would start on 1 January 2028. Not passed when read.|National platform|
BR|now|Goods since 2008. Services move to one national invoice, from 1 November 2026 for small service providers.|NF-e, NFS-e|
CA|no|PDF or paper is accepted.||
CH|no|Only for federal contracts above CHF 5,000.||
CL|now|All taxpayers, since 2018.|SII electronic documents|
CN|no|Digital fapiao are issued nationwide through the tax platform. No general duty to switch was found.|Digital e-fapiao|
CO|now|All VAT taxpayers.|DIAN, UBL 2.1|
CR|now|All taxpayers, version 4.4 since 1 September 2025.|Hacienda 4.4|
CY|no|Only public bodies must receive.|Peppol|
CZ|no|Voluntary between businesses.|ISDOC, EN 16931|
DE|now|Every business must be able to receive one since 1 January 2025. Sending is required from 1 January 2027 above EUR 800,000 turnover and from 1 January 2028 for all.|XRechnung, ZUGFeRD|
DK|no|Sending is voluntary. Bookkeeping systems must support it.|NemHandel, Peppol|Two sources give different start dates in 2027 for the bookkeeping default.
DO|now|Rolled out in stages; one tracker lists 15 November 2026 for the latest.|e-CF|Read from one source.
EC|now|All taxpayers, sent at once since 1 January 2026.|SRI XML|
EE|soon|A registered buyer can already demand one. A general duty has been announced for 2027.|EN 16931|
EG|now|All registered businesses, brought in by stages.|ETA platform|
ES|soon|Turnover above EUR 8 million from 6 October 2027, others from 6 October 2028.|Private platforms and the tax agency's own|The sources differ by days on the first date. Separate rules on billing software (Verifactu) were being postponed.
FI|no|A buyer above EUR 10,000 turnover can ask for one.|Finvoice, Peppol|
FR|now|Every business must be able to receive since 1 September 2026, and large and mid-sized ones must send. Small ones must send from 1 September 2027.|Approved platforms; Factur-X, UBL, CII|
GB|soon|All VAT invoices from April 2029, announced. Law to follow.|To be defined|
GR|now|Turnover above EUR 1 million since 2 March 2026, everybody else from late 2026 with a transition.|myDATA through a certified provider|The sources give 1 October and 2 November 2026 for the second stage.
HR|now|VAT-registered businesses since 1 January 2026, others from 1 January 2027.|eRačun, UBL 2.1|
HU|no|No structured invoice between businesses, but every invoice is reported to the tax office in real time.|Online Számla (NAV)|
ID|now|All VAT-registered businesses.|Coretax e-Faktur|
IE|soon|Large companies from November 2028, businesses trading within the EU from November 2029.|EN 16931|
IL|now|An allocation number is needed on invoices above ILS 5,000 before VAT, from 1 June 2026.|Tax authority allocation number|
IN|now|Businesses with turnover above INR 5 crore, since 1 August 2023.|GST Invoice Registration Portal|
IT|now|All businesses, including sales to consumers.|SdI, FatturaPA|
JP|no|Voluntary.|Peppol JP PINT|
KE|now|All businesses.|KRA eTIMS|
KR|now|Companies since 2011; individuals above KRW 80 million.|NTS e-Tax Invoice|
LT|soon|Proposed from 2028. Public sector now.|Peppol|
LU|soon|A bill would require receiving from 1 January 2028 and sending from 1 July 2028 or 1 January 2029. Public sector now.|Peppol|
LV|soon|Between businesses from 1 January 2028. Public sector now.|Peppol|
MT|no|Only public bodies must accept.|Peppol|
MX|now|All invoices, CFDI 4.0.|SAT and authorised providers|
MY|now|By turnover band since August 2024. The smallest are exempt.|MyInvois|The sources differ on how long the relaxed period lasts.
NG|now|Large businesses first; medium from 1 July 2026; smaller from 1 July 2027.|FIRS Merchant Buyer Solution|Read from one source.
NL|soon|Between businesses from 1 July 2030.|Peppol|
NO|soon|Sending from 1 January 2027 to those able to receive; everybody must receive from 1 January 2030.|EHF 3.0|
NZ|no|Only large suppliers to government, from 1 January 2027.|Peppol PINT A-NZ|
OM|soon|Supplies above OMR 5 million from 1 April 2027, others from 1 October 2027.|Fawtara, Peppol|
PE|now|All taxpayers outside the simplest regime.|SUNAT|
PH|soon|Covered taxpayers were due to start by 31 December 2026.|BIR EIS|Read from one source.
PL|now|Large businesses since 1 February 2026, all others since 1 April 2026, the very smallest from 1 January 2027.|KSeF|
PT|no|Billing must run on certified software with a QR code. PDF invoices need a qualified signature from 1 January 2027.|SAF-T, ATCUD|
RO|now|All businesses, and sales to consumers since 2025.|RO e-Factura|
RS|now|All VAT-registered businesses, since 1 January 2023.|SEF|
SA|now|Everybody issues electronic invoices; linking to the tax authority comes in waves by turnover.|Fatoora (ZATCA)|
SE|no|Only for the public sector.|Peppol|
SG|soon|Invoice data goes to the tax office, for new voluntary registrants now and others in stages from 1 April 2028.|InvoiceNow|
SI|soon|Between businesses from 1 January 2028. Public sector now.|e-SLOG, Peppol|
SK|soon|Domestic sales between VAT payers from 1 January 2027.|Peppol through a certified provider|
TH|no|Voluntary.|e-Tax Invoice|
TR|now|Above a turnover line and in some sectors.|e-Fatura, e-Arşiv|
US|no|No duty.||
UY|now|VAT taxpayers.|CFE|
VN|now|All businesses.|Invoice with a tax authority code|
ZA|soon|Proposed in stages from 2030, under consultation.||`;
export const E_INVOICES: readonly EInvoice[] = R.split("\n").map((l) => { const [cc, status, who, system, check] = l.split("|"); return { cc: cc!, status: status as EStatus, who: who!, system: system!, ...(check ? { check } : {}) }; });
export const eInvoiceFor = (cc: string): EInvoice | null => E_INVOICES.find((e) => e.cc === cc) ?? null;

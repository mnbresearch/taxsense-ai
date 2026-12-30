/*
  US SALES TAX: which states you must register in when you sell from outside.

  Since South Dakota v. Wayfair (2018) a state can make a seller collect its
  sales tax once sales into the state pass a line, with no office there. The
  lines differ, and so does what counts. This compares your sales with them. It
  does not decide whether what you sell is taxable, and a warehouse, employee or
  stock in the state creates a duty at any level of sales.

  Read from the Sales Tax Institute's table as of 1 August 2026 and Avalara's
  list of states that dropped the transaction count.
*/
export const NEXUS_SOURCES = ["https://www.salestaxinstitute.com/resources/economic-nexus", "https://www.avalara.com/blog/en/north-america/2025/06/states-eliminating-economic-nexus-transaction-thresholds.html"] as const;
export const NEXUS_AS_OF = "2026-08-01";
export interface NexusRule { code: string; name: string; sales: number; orders: number | null; /** both lines must be passed */ both: boolean; counts: "gross" | "retail" | "taxable"; period: string; note?: string }
const Y = "this or last calendar year";
const R = `AL|Alabama|250000|||retail|last calendar year
AK|Alaska (local taxes)|100000|||gross|${Y}|No state tax. Many cities and boroughs collect through one shared office.
AZ|Arizona|100000|||gross|${Y}
AR|Arkansas|100000|200||taxable|${Y}
CA|California|500000|||gross|${Y}
CO|Colorado|100000|||retail|${Y}
CT|Connecticut|100000|200|both|retail|the 12 months to 30 September
DC|District of Columbia|100000|200||retail|${Y}|Read from one source.
FL|Florida|100000|||taxable|last calendar year
GA|Georgia|100000|200||retail|${Y}
HI|Hawaii|100000|200||gross|${Y}|General excise tax, paid by the seller.
ID|Idaho|100000|||gross|${Y}
IL|Illinois|100000|||retail|the last 12 months, checked each quarter
IN|Indiana|100000|||gross|${Y}
IA|Iowa|100000|||gross|${Y}
KS|Kansas|100000|||gross|${Y}
KY|Kentucky|100000|||gross|${Y}|The 200-order line ended on 1 August 2026.
LA|Louisiana|100000|||gross|${Y}
ME|Maine|100000|||gross|${Y}
MD|Maryland|100000|200||gross|${Y}
MA|Massachusetts|100000|||gross|${Y}
MI|Michigan|100000|200||gross|last calendar year
MN|Minnesota|100000|200||retail|the last 12 months
MS|Mississippi|250000|||gross|the last 12 months
MO|Missouri|100000|||taxable|the last 12 months, checked each quarter
NE|Nebraska|100000|200||retail|${Y}
NV|Nevada|100000|200||retail|${Y}
NJ|New Jersey|100000|200||gross|${Y}
NM|New Mexico|100000|||taxable|last calendar year|Gross receipts tax.
NY|New York|500000|100|both|gross|the last four sales tax quarters
NC|North Carolina|100000|||gross|${Y}
ND|North Dakota|100000|||taxable|${Y}
OH|Ohio|100000|200||retail|${Y}
OK|Oklahoma|100000|||taxable|${Y}
PA|Pennsylvania|100000|||gross|the last 12 months
RI|Rhode Island|100000|200||gross|last calendar year
SC|South Carolina|100000|||gross|${Y}
SD|South Dakota|100000|||gross|${Y}
TN|Tennessee|100000|||retail|the last 12 months
TX|Texas|500000|||gross|the last 12 months
UT|Utah|100000|||gross|${Y}
VT|Vermont|100000|200||gross|the last four quarters
VA|Virginia|100000|200||retail|${Y}
WA|Washington|100000|||gross|${Y}
WV|West Virginia|100000|200||gross|${Y}
WI|Wisconsin|100000|||gross|${Y}
WY|Wyoming|100000|||gross|${Y}`;
export const NEXUS_RULES: readonly NexusRule[] = R.split("\n").map((l) => { const [code, name, s, o, b, counts, period, note] = l.split("|"); return { code: code!, name: name!, sales: +s!, orders: o ? +o : null, both: b === "both", counts: counts as NexusRule["counts"], period: period!, ...(note ? { note } : {}) }; });
/** Delaware, Montana, New Hampshire and Oregon have no sales tax. */
export const NO_SALES_TAX: ReadonlySet<string> = new Set(["DE", "MT", "NH", "OR"]);
export interface StateSales { state: string; sales: number; orders?: number; /** staff, stock or an office there */ presence?: boolean }
export interface NexusAnswer { code: string; name: string; status: "register" | "close" | "no" | "none"; why: string; rule: NexusRule | null }
const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const NAMES: Record<string, string> = { DE: "Delaware", MT: "Montana", NH: "New Hampshire", OR: "Oregon" };
export function findState(q: string): string | null {
  const s = q.trim(), u = s.toUpperCase();
  if (NO_SALES_TAX.has(u) || NEXUS_RULES.some((r) => r.code === u)) return u;
  const l = s.toLowerCase();
  return NEXUS_RULES.find((r) => r.name.toLowerCase() === l || r.name.toLowerCase().split(" (")[0] === l)?.code ?? Object.entries(NAMES).find(([, n]) => n.toLowerCase() === l)?.[0] ?? null;
}
export function nexusFor(rows: StateSales[]): NexusAnswer[] {
  const rank = { register: 0, close: 1, no: 2, none: 3 };
  return rows.map((x): NexusAnswer => {
    const code = findState(x.state) ?? x.state.toUpperCase();
    if (NO_SALES_TAX.has(code)) return { code, name: NAMES[code]!, status: "none", why: "This state has no sales tax.", rule: null };
    const r = NEXUS_RULES.find((y) => y.code === code);
    if (!r) return { code, name: x.state, status: "none", why: "Not a US state we know.", rule: null };
    if (x.presence) return { code, name: r.name, status: "register", why: "Staff, stock or an office in the state is enough on its own, whatever you sell.", rule: r };
    const s = Math.max(0, x.sales || 0), o = Math.max(0, x.orders ?? 0), bySales = s >= r.sales, byOrders = r.orders !== null && o >= r.orders;
    const line = `${usd(r.sales)}${r.orders ? ` ${r.both ? "and" : "or"} ${r.orders} orders` : ""} in ${r.period}`;
    const over = r.both ? bySales && byOrders : bySales || byOrders;
    if (over) return { code, name: r.name, status: "register", why: `Past the line of ${line}. It counts ${r.counts} sales.`, rule: r };
    const near = r.both ? s >= r.sales * 0.8 && o >= r.orders! * 0.8 : s >= r.sales * 0.8 || (r.orders !== null && o >= r.orders * 0.8);
    return { code, name: r.name, status: near ? "close" : "no", why: `${near ? "Close to" : "Under"} the line of ${line}. ${usd(Math.max(0, r.sales - s))} of sales left.`, rule: r };
  }).sort((a, b) => rank[a.status] - rank[b.status] || a.name.localeCompare(b.name));
}

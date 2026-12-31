import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../../_marketing/Chrome";
import CapitalGains from "./CapitalGains";

export const metadata: Metadata = {
  title: "Capital gains from your broker's statement: tax, losses and Schedule 112A | TaxSense AI",
  description: "Drop in the tax P&L from your broker. Every sale gets its rule, losses are set off in the order the Act gives, and you see the tax, the lots to hold a little longer, and Schedule 112A in Excel.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/capital-gains" },
};
export default function Page() {
  return (<><SiteNav current="/tools" /><CapitalGains /><SiteFooter /></>);
}

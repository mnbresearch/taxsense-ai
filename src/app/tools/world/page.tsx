import type { Metadata } from "next";
import WorldDesk from "./WorldDesk";
import { TAX_COUNTS } from "@/lib/world";

export const metadata: Metadata = {
  title: "Tax by Country: selling abroad, take-home pay, US sales tax, VAT numbers | TaxSense AI",
  description: `VAT, company tax and withholding rates for ${TAX_COUNTS.countries} countries, take-home pay in ${TAX_COUNTS.personal}, US sales tax lines by state, and a check on ${TAX_COUNTS.numbers} countries' tax numbers. With sources. Free.`,
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/world" },
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, one = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 40) : undefined);
  return <WorldDesk tab={one(q.tab)} country={one(q.country)} />;
}

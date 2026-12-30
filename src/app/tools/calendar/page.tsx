import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../../_marketing/Chrome";
import DueDates from "../../_dates/DueDates";
import { PRESETS, todayIn } from "@/lib/dueDates";

export const metadata: Metadata = {
  title: "Compliance calendar for clients: TDS, GST, income tax, PF and ROC | TaxSense AI",
  description: "A live calendar of every filing for a business: monthly TDS and GST, quarterly statements, advance tax, tax audit, PF and ESI, company and LLP forms. Subscribe once and it stays current, or write to a client in one press.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/tools/calendar" },
};
export const revalidate = 3600;

export default function Page() {
  return (<><SiteNav current="/tools" />
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-stone-900 sm:text-4xl">Compliance calendar</h1>
      <p className="mb-8 mt-3 max-w-2xl text-stone-700">Every filing a business has to make, by month. Subscribe to it, or tell a client about a date in one press. For a whole client list, use <a href="/pro/due" className="font-semibold text-brand-700 underline underline-offset-2">the due-date board</a>.</p>
      <DueDates today={todayIn()} start={PRESETS.find((p) => p.id === "company")!.applies} />
    </main><SiteFooter /></>);
}

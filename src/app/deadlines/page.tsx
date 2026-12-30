import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../_marketing/Chrome";
import DueDates from "../_dates/DueDates";
import { todayIn } from "@/lib/dueDates";

export const metadata: Metadata = {
  alternates: { canonical: "/deadlines" },
  title: "Tax due dates in India: income tax, TDS, GST, PF, ROC, with reminders | TaxSense AI",
  description: "Say who you are and see only your dates: advance tax, returns, TDS, GST monthly or quarterly, PF and ESI, company and LLP forms. Subscribe in Google, Apple or Outlook Calendar, or get an email a week and a day before.",
};
export const revalidate = 3600;

export default function DeadlinesPage() {
  return (<><SiteNav current="/deadlines" />
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold leading-tight text-stone-900 sm:text-4xl">Your tax due dates, and nobody else&apos;s</h1>
      <p className="mb-8 mt-3 max-w-2xl text-stone-700">Income tax, TDS, GST, PF and ESI, and the Registrar of Companies. Say who you are, then have the dates in your calendar or your inbox. Free, with no account.</p>
      <DueDates today={todayIn()} start={["itr", "advance-tax", "business", "audit"]} />
    </main><SiteFooter /></>);
}

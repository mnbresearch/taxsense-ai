import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../../_marketing/Chrome";
import Board from "./Board";

export const metadata: Metadata = { title: "Due-date board: every client's filings on one page | TaxSense AI", description: "What is due for each client, who has done it, and an email to each before the date.", robots: { index: false } };

export default function Page() {
  return (<><SiteNav current="/professional" />
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-sm"><a href="/pro/clients" className="font-semibold text-brand-700 hover:underline">Client Workbook</a></p>
      <h1 className="mt-1 text-3xl font-bold text-stone-900">Due dates, client by client</h1>
      <p className="mb-6 mt-2 max-w-2xl text-stone-700">Tick what is done. Clients you choose are emailed before each date, and what you ticked is left out.</p>
      <Board />
    </main><SiteFooter /></>);
}

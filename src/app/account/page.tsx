import type { Metadata } from "next";
import Link from "next/link";
import YourData from "./YourData";

export const metadata: Metadata = {
  title: "Your data | TaxSense AI",
  description: "Download everything TaxSense holds about you, or delete your account.",
  alternates: { canonical: "/account" },
  robots: { index: false },
};

/**
 * The page /api/account always needed. The route has offered export (GET),
 * deletion with a 30-day grace (DELETE) and cancellation (PATCH) since the
 * data-rights work, and the landing FAQ told people they could do both "from
 * the app" — but nothing in the app called it. This is that caller.
 */
export default function AccountPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/app" className="text-sm font-bold text-brand-700">← Back to the app</Link>
      <h1 className="mt-6 text-3xl font-bold text-stone-800">Your data</h1>
      <p className="mt-2 text-stone-600">
        Everything TaxSense holds about you, yours to take or remove — as the Digital Personal Data Protection Act, 2023 provides.
      </p>
      <YourData />
      <p className="mt-10 text-xs text-stone-400">
        What we hold and why is set out in the <Link href="/privacy" className="underline">Privacy Policy</Link>. Questions: contact@mnbresearch.com.
      </p>
    </main>
  );
}

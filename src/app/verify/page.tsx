import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "../_marketing/Chrome";
import VerifyClient from "./VerifyClient";

export const metadata: Metadata = {
  title: "Check a proof | TaxSense AI",
  description: "Check a sealed tax computation, notice reading, citation certificate, compliance passport or audit file from any MNB product. No account needed, and nothing you check is stored.",
  alternates: { canonical: "https://taxsense.mnbresearch.com/verify" },
};

export default function Page() {
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-extrabold text-stone-900 sm:text-4xl">Check a proof</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600">
          Open a proof link, or paste one here. It works for proofs from TaxSense, NyayaAI, MNB Cortex and AuditFlow. You need no account, and nothing you check is stored.
        </p>
        <VerifyClient />
        <section className="mt-12 border-t border-stone-200 pt-6 text-sm leading-relaxed text-stone-600">
          <h2 className="text-base font-bold text-stone-900">How to check without us</h2>
          <p className="mt-2">
            A proof is a plain JSON record. Remove its <code>signature</code>, write the rest as JSON with sorted keys, and check the Ed25519 signature against the
            issuer&apos;s public key, published at <a className="font-semibold text-brand-700 underline" href="/api/proof/keys">/api/proof/keys</a>. Any cryptography library can do it.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

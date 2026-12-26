/**
 * A tax computation anyone can repeat. The proof carries the figures; the link
 * carries the inputs (after the "#"); the verify page runs the same engine again
 * and says whether the numbers come out the same.
 */
import { computeBoth } from "@/lib/tax-engine";
import type { TaxProfile } from "@/lib/tax-engine";
import { decodeProfile, encodeProfile } from "@/lib/share";
import { canonicalJson, issueProof, sha256Hex, verifyUrl, type MnbProof, type ProofKeyPair, type ProofLine } from "./mnb-proof";

const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;
const inputsHash = (p: TaxProfile) => sha256Hex(canonicalJson(p));

function computationLines(p: TaxProfile): ProofLine[] {
  const c = computeBoth(p);
  const row = (name: string, r: (typeof c)["old"], basis: string): ProofLine[] => [
    { label: `${name}: total income`, value: inr(r.totalIncome), status: "info" },
    { label: `${name}: total tax`, value: inr(r.totalTaxLiability), basis, status: "confirmed" },
  ];
  return [
    ...row("New regime", c.new, "s.115BAC(1A), s.87A, cess at 4%"),
    ...row("Old regime", c.old, "Slab rates, Chapter VI-A, cess at 4%"),
    { label: "Lower tax", value: c.recommended === "new" ? "New regime" : "Old regime", basis: `Difference ${inr(c.savings)}`, status: "confirmed" },
  ];
}

export function issueComputation(key: ProofKeyPair, profile: TaxProfile, subject: string): { proof: MnbProof; url: string } {
  const proof = issueProof("taxsense", key, {
    kind: "tax_computation",
    title: "Income-tax computation, FY 2025-26 (AY 2026-27)",
    subject: subject.trim() || "Name not stated",
    lines: computationLines(profile),
    not_checked: [
      "The inputs are the taxpayer's own statements. TaxSense did not see the documents behind them.",
      "This is a computation, not a filed return or an acknowledgement.",
    ],
    documents: [{ name: "Inputs to the computation", sha256: inputsHash(profile) }],
  });
  return { proof, url: `${verifyUrl("taxsense", proof)}&i=${encodeProfile(profile)}` };
}

/** Runs the engine again on the inputs in the link and compares line by line. */
export function recomputeAgainst(proof: MnbProof, encoded: string): { matches: boolean; detail: string } | null {
  if (proof.issuer !== "taxsense" || proof.kind !== "tax_computation" || encoded.length > 20_000) return null;
  const d = decodeProfile(encoded);
  if (!d.ok) return { matches: false, detail: "The inputs in this link could not be read, so the computation was not repeated." };
  if (inputsHash(d.profile) !== proof.documents[0]?.sha256) return { matches: false, detail: "The inputs in this link are not the ones that were sealed." };
  const now = computationLines(d.profile);
  const off = now.filter((l, i) => proof.lines[i]?.value !== l.value);
  return off.length
    ? { matches: false, detail: `Repeating it today gives a different ${off[0].label.toLowerCase()} (${off[0].value}). The rules in the engine may have been corrected since it was sealed.` }
    : { matches: true, detail: "We ran the computation again just now from the same inputs. Every figure came out the same." };
}

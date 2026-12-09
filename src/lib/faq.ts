/**
 * The landing page's "Fair questions", shared so /platform and /connectors can
 * repeat an answer by its question instead of keeping a second copy that
 * drifts. The landing page renders all of them and their FAQPage data.
 */
export const FAQ: [string, string][] = [
  ["How do I know the numbers are right?", "AI only reads your words; the tax itself is computed by a deterministic, section-cited engine — same input, same answer. It ships with 280+ automated checks against hand-computed cases (slabs, 87A with marginal relief, HRA Rule 2A, capital gains, 234 interest), runs a self-test on every deployment, and “Show the working” lets you verify every line."],
  ["Is my financial data safe?", "Saved profiles are protected by row-level security so only your login can read them; the 26AS reconciliation runs entirely in your browser; your data is never used to train AI. You can download everything we hold or delete your account from Your data (/account) — deletion completes after a 30-day grace period, and signing in again within it cancels."],
  ["Can it file my return?", "TaxSense prepares everything — computation, regime choice, ITR form, document checklist, filing sheet and summary PDF. You (or your CA) file on the income-tax portal, or choose Filed For You and an expert handles it end to end. The ITR-1 JSON export is a draft for review, not a certified upload."],
  ["Who is it for?", "Salaried employees, freelancers and business owners (including presumptive 44AD/44ADA), investors and property sellers, NRIs checking residency, and the CAs, tax lawyers and students who work with them."],
  ["How does paying work?", "Most of TaxSense is free. Paid plans can be bought online by UPI, card or netbanking through Cashfree and activate automatically — or request a call and we set you up personally with a GST invoice. Cancel any time."],
  ["I missed the deadline — can it still help?", "Yes. The Filing Kit flags a belated return u/s 139(4), the late fee u/s 234F and 234A interest, and the deadline calendar shows what's still open for FY 2025-26."],
];

/** Pick answers by question; a question that is not here is a test failure, not a silent gap. */
export function faqsByQuestion(questions: string[]): [string, string][] {
  return questions.map((q) => FAQ.find(([fq]) => fq === q)).filter((f): f is [string, string] => Boolean(f));
}

/** Which of the questions above each marketing page repeats. */
export const PAGE_FAQS: Record<"/platform" | "/connectors", string[]> = {
  "/platform": ["How do I know the numbers are right?", "Who is it for?", "Can it file my return?", "I missed the deadline — can it still help?"],
  "/connectors": ["Can it file my return?", "Is my financial data safe?"],
};

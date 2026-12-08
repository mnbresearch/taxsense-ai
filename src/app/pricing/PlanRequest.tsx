"use client";

/**
 * Plan purchase / request (batches 15 + 82).
 * If Cashfree is configured, the same form pays online (hosted checkout);
 * otherwise it degrades to the personal request-and-call flow.
 */
import { useEffect, useState } from "react";
import Consent from "../Consent";
import { trackEvent } from "../track";

const PAY_OPTIONS: Record<string, { key: string; label: string }[]> = {
  pro: [
    { key: "pro-monthly", label: "Pay ₹1,499 — 1 month" },
    { key: "pro-yearly", label: "Pay ₹14,999 — 1 year" },
  ],
  business: [
    { key: "business-monthly", label: "Pay ₹4,999 — 1 month" },
    { key: "business-yearly", label: "Pay ₹49,999 — 1 year" },
  ],
  filed: [{ key: "filed-once", label: "Pay ₹7,999 — one return" }],
  concierge: [
    { key: "concierge-monthly", label: "Pay ₹9,999 — 1 month" },
    { key: "concierge-yearly", label: "Pay ₹99,999 — 1 year" },
  ],
  enterprise: [
    { key: "enterprise-monthly", label: "Pay ₹19,999 — 1 month" },
    { key: "enterprise-yearly", label: "Pay ₹1,99,999 — 1 year" },
  ],
};

function payOptionsFor(plan: string) {
  const p = plan.trim().toLowerCase();
  if (p.startsWith("enterprise")) return PAY_OPTIONS.enterprise;
  if (p.startsWith("business")) return PAY_OPTIONS.business;
  if (p.startsWith("concierge")) return PAY_OPTIONS.concierge;
  if (p.startsWith("filed")) return PAY_OPTIONS.filed;
  if (p.startsWith("pro")) return PAY_OPTIONS.pro;
  return [];
}

declare global { interface Window { Cashfree?: any } }

async function loadScript(src: string): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("sdk load failed"));
    document.head.appendChild(s);
  }).catch(() => {});
}

async function loadCashfreeSdk(): Promise<any | null> {
  if (window.Cashfree) return window.Cashfree;
  await loadScript("https://sdk.cashfree.com/js/v3/cashfree.js");
  // Ad-blockers kill third-party scripts — our same-origin proxy always loads.
  if (!window.Cashfree) await loadScript("/api/pay/sdk");
  return window.Cashfree ?? null;
}

export default function PlanRequest({ plan, cta = "Request this plan" }: { plan: string; cta?: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [gstin, setGstin] = useState("");
  const [showB2B, setShowB2B] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const [payEnabled, setPayEnabled] = useState(false);
  const [consent, setConsent] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetch("/api/pay/create-order")
      .then((r) => r.json())
      .then((d) => setPayEnabled(!!d.enabled))
      .catch(() => {});
  }, [open]);

  const fieldsOk = name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && phone.replace(/\D/g, "").length >= 10;

  async function payNow(planKey: string) {
    if (!fieldsOk || state === "busy") { setMsg("Fill name, email and phone first."); setState("error"); return; }
    if (!consent) { setMsg("Please tick the consent box to continue."); setState("error"); return; }
    setState("busy"); setMsg("");
    try {
      const res = await fetch("/api/pay/create-order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          planKey,
          email,
          name,
          phone,
          consent,
          companyName: companyName.trim() || undefined,
          gstin: gstin.trim().toUpperCase() || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok || !d.paymentSessionId) throw new Error(d.error ?? "could not start payment");
      const BLOCKED_MSG =
        "The payment page didn't open — an ad-blocker or network filter is likely blocking cashfree.com. Pause it for one payment, or open this page on your phone and pay there.";
      const Cashfree = await loadCashfreeSdk();
      if (Cashfree && d.paymentSessionId) {
        const cf = Cashfree({ mode: d.mode === "production" ? "production" : "sandbox" });
        await cf.checkout({ paymentSessionId: d.paymentSessionId, redirectTarget: "_self" });
        // If the redirect to Cashfree succeeded this code never runs. Still
        // here after 2.5s ⇒ the checkout domain itself is blocked client-side.
        await new Promise((r) => setTimeout(r, 2500));
        throw new Error(BLOCKED_MSG);
      } else {
        // Ad-blockers swallow the SDK script — fall back to an official
        // hosted Payment Link (server-created, QR + UPI, no SDK needed).
        const res2 = await fetch("/api/pay/create-order", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ planKey, email, name, phone, link: true, consent }),
        });
        const d2 = await res2.json().catch(() => ({}));
        if (!res2.ok || !d2.linkUrl) throw new Error(BLOCKED_MSG);
        window.location.assign(d2.linkUrl);
      }
      setState("idle");
    } catch (err: any) {
      setState("error");
      setMsg(err.message ?? "payment could not start — try Request instead");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    try {
      const res = await fetch("/api/access-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, name: name || undefined, phone: phone || undefined, plan, source: "pricing", consent, marketing }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "failed");
      setState("done");
      setMsg("Request received — confirmation sent to your email. We'll contact you shortly.");
    } catch (err: any) {
      setState("error");
      setMsg(err.message ?? "Something went wrong — try again.");
    }
  }

  if (state === "done")
    return <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-center text-xs font-medium text-green-800">✓ {msg}</div>;

  if (!open)
    return (
      <button onClick={() => { setOpen(true); trackEvent("plan_selected", { plan: plan.trim().split(/\s+/)[0].toLowerCase() }); }} className="w-full rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
        {cta}
      </button>
    );

  const payOpts = payOptionsFor(plan);

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name"
        className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-hidden focus:border-brand-600" />
      <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com"
        className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-hidden focus:border-brand-600" />
      <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 phone number" pattern="[+\d][\d\s\-()]{6,}"
        className="rounded-lg border border-stone-300 px-3 py-2 text-sm outline-hidden focus:border-brand-600" />
      <button
        type="button"
        onClick={() => setShowB2B(!showB2B)}
        className="text-left text-xs font-semibold text-brand-700 hover:underline"
      >
        {showB2B ? "− Hide B2B Invoicing Details" : "+ Add GSTIN for B2B Tax Invoice (Input Tax Credit)"}
      </button>
      {showB2B && (
        <div className="flex flex-col gap-2 rounded-lg bg-stone-50 p-2.5 border border-stone-200">
          <input
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Company / Business Legal Name"
            className="rounded-md border border-stone-300 px-2.5 py-1.5 text-xs outline-hidden focus:border-brand-600"
          />
          <input
            value={gstin}
            onChange={(e) => setGstin(e.target.value.toUpperCase())}
            placeholder="Buyer GSTIN (e.g. 07AAFCA1234F1Z5)"
            maxLength={15}
            className="rounded-md border border-stone-300 px-2.5 py-1.5 text-xs font-mono uppercase outline-hidden focus:border-brand-600"
          />
          <span className="text-[10px] text-stone-500">
            A GST-compliant tax invoice with your GSTIN will be automatically generated.
          </span>
        </div>
      )}
      <Consent consent={consent} setConsent={setConsent} marketing={marketing} setMarketing={setMarketing} purpose="process this order or request and contact me about it" />
      <p className="text-[10px] text-stone-400">
        Payments are covered by our <a href="/terms" target="_blank" className="underline">Terms</a> and <a href="/refund" target="_blank" className="underline">Refund &amp; Cancellation Policy</a>.
      </p>
      {payEnabled && payOpts.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {payOpts.map((o) => (
            <button key={o.key} type="button" onClick={() => payNow(o.key)} disabled={state === "busy"}
              className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
              {state === "busy" ? "Starting secure checkout…" : `⚡ ${o.label}`}
            </button>
          ))}
          <p className="text-center text-[10px] text-stone-400">Secure checkout by Cashfree — UPI, cards, netbanking. Plan activates automatically.</p>
        </div>
      )}
      <button type="submit" disabled={state === "busy"}
        className={payEnabled && payOpts.length > 0
          ? "rounded-lg border border-brand-600 px-4 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
          : "rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"}>
        {state === "busy" ? "Working…" : payEnabled && payOpts.length > 0 ? "Or request a call instead" : `Request ${plan}`}
      </button>
      {state === "error" && <p className="text-xs text-red-600">{msg}</p>}
      <p className="text-center text-[11px] text-stone-400">
        {payEnabled && payOpts.length > 0
          ? "Pay online for instant activation, or request and we call you to set up."
          : "You get an instant email confirmation. We call you to complete setup — no payment online yet."}
      </p>
    </form>
  );
}

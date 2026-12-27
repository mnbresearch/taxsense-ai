/**
 * MNB partner programme — the client every product copies.
 *
 * One file, no dependencies, runs on Node 18+, Vercel functions and Supabase
 * Edge (Deno): it uses only fetch and Web Crypto. The canonical copy lives in
 * mnb-cortex/ops/affiliate/; each product keeps an identical copy.
 *
 * What a product does with it:
 *   1. Keep ?aff=<code> in a first-party cookie `mnb_aff` for 30 days
 *      (last click: a newer code replaces an older one).
 *   2. When a signed-in customer starts a checkout, call affiliateLead() with
 *      the cookie's code and a stable customer key (workspace/org/user id).
 *   3. When a subscription payment succeeds, call affiliatePayment() with the
 *      SAME customer key. Report every payment; Cortex decides whether it is
 *      attributed and what it is worth.
 *
 * Never throws and never waits longer than TIMEOUT_MS: a partner report must
 * not delay or fail a customer's payment. Without AFFILIATE_SECRET it does
 * nothing at all.
 */

export const AFF_COOKIE = "mnb_aff";
export const AFF_COOKIE_DAYS = 30;
const TIMEOUT_MS = 4000;

type Env = { secret: string; api: string };

function env(): Env | null {
  const g = globalThis as { process?: { env?: Record<string, string | undefined> }; Deno?: { env?: { get?: (k: string) => string | undefined } } };
  const read = (k: string): string =>
    (g.process?.env?.[k] ?? g.Deno?.env?.get?.(k) ?? "").toString().trim();
  const secret = read("AFFILIATE_SECRET");
  if (!secret) return null;
  return { secret, api: read("AFFILIATE_API_URL") || "https://cortex.mnbresearch.com" };
}

/** Lowercase, 3–32 chars of a-z, 0-9 and '-'. Anything else is ignored. */
export function normalizeAffCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const c = String(raw).trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]{2,31}$/.test(c) ? c : null;
}

/**
 * For a Next.js proxy/middleware: if the URL carries ?aff=<code>, set the
 * 30-day cookie on the response. Last click: always overwrites.
 */
export function setAffiliateCookie<R extends { cookies: { set: (name: string, value: string, options: Record<string, unknown>) => unknown } }>(
  searchParams: URLSearchParams,
  res: R,
): R {
  const code = normalizeAffCode(searchParams.get("aff"));
  if (code) {
    res.cookies.set(AFF_COOKIE, code, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: AFF_COOKIE_DAYS * 86400 });
  }
  return res;
}

/** Read the code from a Cookie header string. */
export function affCodeFromCookieHeader(header: string | null | undefined): string | null {
  if (!header) return null;
  const m = String(header).match(/(?:^|;\s*)mnb_aff=([^;]+)/);
  return m ? normalizeAffCode(decodeURIComponent(m[1])) : null;
}

async function hmacHex(secret: string, msg: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function send(event: Record<string, unknown>): Promise<{ ok: boolean; [k: string]: unknown }> {
  const e = env();
  if (!e) return { ok: false, reason: "not_configured" };
  try {
    const body = JSON.stringify(event);
    const ts = String(Date.now());
    const res = await fetch(`${e.api}/api/affiliate/event`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-mnb-aff-timestamp": ts,
        "x-mnb-aff-signature": await hmacHex(e.secret, `${ts}.${body}`),
      },
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const json = (await res.json().catch(() => ({}))) as { reason?: string };
    if (!res.ok) console.warn("[affiliate] report refused", res.status, json?.reason || "");
    return { ok: res.ok, ...json };
  } catch (err) {
    console.warn("[affiliate] report failed", err instanceof Error ? err.message : err);
    return { ok: false, reason: "network" };
  }
}

/** A customer who arrived on a partner link started a checkout. */
export async function affiliateLead(input: {
  product: string;
  customerKey: string;
  code: string | null | undefined;
  label?: string | null;
}) {
  const code = normalizeAffCode(input.code);
  if (!code || !input.customerKey) return { ok: false, reason: "no_code" };
  return send({ type: "lead", product: input.product, customer_key: String(input.customerKey), code, label: input.label || null });
}

/**
 * A subscription payment succeeded. Report every one, attributed or not.
 * `amount` is in RUPEES as charged (GST included unless gstInclusive=false).
 */
export async function affiliatePayment(input: {
  product: string;
  customerKey: string;
  paymentId: string;
  amount: number;
  currency?: string;
  paidAt?: string | Date;
  code?: string | null;
  label?: string | null;
  gstInclusive?: boolean;
}) {
  const amount = Number(input.amount);
  if (!input.customerKey || !input.paymentId || !Number.isFinite(amount) || amount <= 0) {
    return { ok: false, reason: "bad_input" };
  }
  return send({
    type: "payment",
    product: input.product,
    customer_key: String(input.customerKey),
    payment_id: String(input.paymentId),
    amount_paise: Math.round(amount * 100),
    currency: input.currency || "INR",
    paid_at: input.paidAt ? new Date(input.paidAt).toISOString() : new Date().toISOString(),
    code: normalizeAffCode(input.code),
    label: input.label || null,
    gst_inclusive: input.gstInclusive !== false,
  });
}

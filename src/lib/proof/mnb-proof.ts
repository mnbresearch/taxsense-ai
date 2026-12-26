/**
 * MNB PROOF v1 — one signed record format for every MNB product.
 *
 * A proof says what was checked, what was NOT checked, which documents it covers
 * (by SHA-256) and when, and is signed with the issuing product's Ed25519 key.
 * The whole record travels inside the link, after the "#", so the reader's
 * browser never puts it in a server log and the issuer does not need to keep a copy.
 * Anyone can check one: canonical JSON of the record without `signature`, UTF-8,
 * Ed25519 against the public key at <issuer origin>/api/proof/keys.
 *
 * This file is identical in every MNB repository. Change it in all of them or
 * in none: a verifier that disagrees with the issuer calls a true proof forged.
 * Server only (node:crypto, node:zlib).
 */
import { createHash, createPrivateKey, createPublicKey, hkdfSync, randomBytes, sign, verify, type KeyObject } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";

export const PROOF_SCHEMA = "mnb.proof.v1";

/** The only origins a verifier will ask for a key. A proof cannot name its own. */
export const PROOF_ISSUERS = {
  taxsense: { name: "TaxSense AI", origin: "https://taxsense.mnbresearch.com" },
  nyaya: { name: "NyayaAI", origin: "https://nyaya.mnbresearch.com" },
  cortex: { name: "MNB Cortex", origin: "https://cortex.mnbresearch.com" },
  auditflow: { name: "AuditFlow", origin: "https://auditflow.mnbresearch.com" },
} as const;
export type ProofIssuer = keyof typeof PROOF_ISSUERS;

export type ProofLine = {
  label: string;
  value: string;
  /** What the value rests on: a section, a document, a mail, a rule. */
  basis?: string;
  status?: "confirmed" | "not_confirmed" | "info";
};
export type ProofDocument = { name: string; sha256: string };

export type ProofBody = {
  kind: string;
  title: string;
  /** Who or what the proof is about, as the issuer's customer chose to state it. */
  subject: string;
  lines: ProofLine[];
  /** Said out loud on every rendering. A proof that hides its limits is a badge. */
  not_checked: string[];
  documents: ProofDocument[];
  expires_at?: string | null;
};
export type MnbProof = ProofBody & {
  schema: typeof PROOF_SCHEMA;
  issuer: ProofIssuer;
  id: string;
  issued_at: string;
  key_id: string;
  signature: string;
};

export type ProofKeyPair = { privateKey: KeyObject; publicKeyHex: string; keyId: string };
export type PublicKeyEntry = { keyId: string; publicKeyHex: string };

export const sha256Hex = (d: string | Uint8Array) => createHash("sha256").update(d).digest("hex");

/** Sorted-key JSON; the same rule as @auditflow/verify. */
export function canonicalJson(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonicalJson(o[k])}`).join(",")}}`;
}

const PKCS8 = Buffer.from("302e020100300506032b657004220420", "hex");
const SPKI = Buffer.from("302a300506032b6570032100", "hex");
export const keyIdFor = (publicKeyHex: string) => sha256Hex(Buffer.from(publicKeyHex, "hex")).slice(0, 16);

export function keyFromSeed(seed: Uint8Array): ProofKeyPair {
  if (seed.length !== 32) throw new Error("An Ed25519 seed is 32 bytes");
  const privateKey = createPrivateKey({ key: Buffer.concat([PKCS8, Buffer.from(seed)]), format: "der", type: "pkcs8" });
  const spki = createPublicKey(privateKey).export({ format: "der", type: "spki" }) as Buffer;
  const publicKeyHex = spki.subarray(spki.length - 32).toString("hex");
  return { privateKey, publicKeyHex, keyId: keyIdFor(publicKeyHex) };
}

/**
 * PROOF_SIGNING_SEED (64 hex) if set; otherwise derived with HKDF, under a label
 * used for nothing else, from the first long secret the app already has. Null
 * means no key at all, and callers must refuse to issue rather than issue unsigned.
 */
export function resolveKey(issuer: ProofIssuer, seedHex: string | undefined, fallbacks: Array<string | undefined>): ProofKeyPair | null {
  const seed = (seedHex ?? "").trim();
  if (/^[0-9a-fA-F]{64}$/.test(seed)) return keyFromSeed(Buffer.from(seed, "hex"));
  const master = fallbacks.map((s) => (s ?? "").trim()).find((s) => s.length >= 24);
  if (!master) return null;
  return keyFromSeed(new Uint8Array(hkdfSync("sha256", Buffer.from(master, "utf8"), Buffer.alloc(0), `mnb.proof.${issuer}.ed25519.v1`, 32)));
}

const clip = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").slice(0, n);

export function issueProof(issuer: ProofIssuer, key: ProofKeyPair, body: ProofBody, now = new Date()): MnbProof {
  const unsigned = {
    schema: PROOF_SCHEMA as typeof PROOF_SCHEMA,
    issuer,
    id: `mnb_${randomBytes(9).toString("base64url")}`,
    issued_at: now.toISOString(),
    kind: clip(body.kind, 40),
    title: clip(body.title, 160),
    subject: clip(body.subject, 200),
    lines: body.lines.slice(0, 200).map((l) => ({
      label: clip(l.label, 240),
      value: clip(l.value, 600),
      ...(l.basis ? { basis: clip(l.basis, 400) } : {}),
      ...(l.status ? { status: l.status } : {}),
    })),
    not_checked: body.not_checked.slice(0, 40).map((s) => clip(s, 400)),
    documents: body.documents.slice(0, 60).map((d) => ({ name: clip(d.name, 160), sha256: clip(d.sha256, 64) })),
    expires_at: body.expires_at ?? null,
    key_id: key.keyId,
  };
  return { ...unsigned, signature: sign(null, Buffer.from(canonicalJson(unsigned), "utf8"), key.privateKey).toString("base64") };
}

export function signatureValid(p: MnbProof, publicKeyHex: string): boolean {
  try {
    if (!/^[0-9a-f]{64}$/.test(publicKeyHex) || keyIdFor(publicKeyHex) !== p.key_id) return false;
    const { signature, ...rest } = p;
    const pub = createPublicKey({ key: Buffer.concat([SPKI, Buffer.from(publicKeyHex, "hex")]), format: "der", type: "spki" });
    return verify(null, Buffer.from(canonicalJson(rest), "utf8"), pub, Buffer.from(signature, "base64"));
  } catch {
    return false;
  }
}

export type ProofVerdict =
  | { ok: true; proof: MnbProof; expired: boolean; withdrawn: boolean }
  | { ok: false; reason: "unreadable" | "unknown_issuer" | "no_key" | "bad_signature"; proof?: MnbProof };

const isStr = (v: unknown): v is string => typeof v === "string";

/** Shape only. Everything a stranger sends is untrusted until the signature says otherwise. */
export function parseProof(raw: unknown): MnbProof | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const p = raw as Record<string, unknown>;
  if (p.schema !== PROOF_SCHEMA) return null;
  for (const k of ["issuer", "id", "issued_at", "kind", "title", "subject", "key_id", "signature"]) if (!isStr(p[k])) return null;
  if (!Array.isArray(p.lines) || p.lines.length > 200 || !Array.isArray(p.not_checked) || !Array.isArray(p.documents)) return null;
  for (const l of p.lines as unknown[]) if (!l || typeof l !== "object" || !isStr((l as ProofLine).label) || !isStr((l as ProofLine).value)) return null;
  if (!(p.not_checked as unknown[]).every(isStr)) return null;
  for (const d of p.documents as unknown[]) if (!d || typeof d !== "object" || !isStr((d as ProofDocument).name) || !isStr((d as ProofDocument).sha256)) return null;
  if (p.expires_at !== null && p.expires_at !== undefined && !isStr(p.expires_at)) return null;
  if (!Number.isFinite(Date.parse(p.issued_at as string))) return null;
  return p as unknown as MnbProof;
}

/**
 * keysFor is given only an allowlisted issuer, never a URL from the proof.
 * withdrawnFor returns the ids an issuer has taken back since it signed them.
 */
export async function verifyProof(
  raw: unknown,
  keysFor: (issuer: ProofIssuer) => Promise<PublicKeyEntry[]>,
  now = new Date(),
  withdrawnFor: (issuer: ProofIssuer) => Promise<string[]> = async () => [],
): Promise<ProofVerdict> {
  const proof = parseProof(raw);
  if (!proof) return { ok: false, reason: "unreadable" };
  if (!Object.prototype.hasOwnProperty.call(PROOF_ISSUERS, proof.issuer)) return { ok: false, reason: "unknown_issuer", proof };
  const key = (await keysFor(proof.issuer)).find((k) => k.keyId === proof.key_id);
  if (!key) return { ok: false, reason: "no_key", proof };
  if (!signatureValid(proof, key.publicKeyHex)) return { ok: false, reason: "bad_signature", proof };
  return {
    ok: true, proof,
    expired: !!proof.expires_at && Date.parse(proof.expires_at) < now.getTime(),
    withdrawn: (await withdrawnFor(proof.issuer)).includes(proof.id),
  };
}

// ── The link ────────────────────────────────────────────────────────────────

const MAX_UNPACKED = 400_000;
export const packProof = (p: MnbProof) => deflateRawSync(Buffer.from(JSON.stringify(p), "utf8"), { level: 9 }).toString("base64url");

/** Accepts the packed form, a whole link, or the JSON itself. Bounded: a small paste cannot inflate without limit. */
export function unpackProof(input: unknown): unknown {
  if (input && typeof input === "object") return input;
  let s = String(input ?? "").trim();
  if (!s || s.length > MAX_UNPACKED) return null;
  try {
    if (s.startsWith("{")) return JSON.parse(s);
    if (s.includes("#")) s = s.slice(s.lastIndexOf("#") + 1);
    s = s.replace(/^p=/, "").split("&")[0];
    if (!/^[A-Za-z0-9_-]+$/.test(s)) return null;
    return JSON.parse(inflateRawSync(Buffer.from(s, "base64url"), { maxOutputLength: MAX_UNPACKED }).toString("utf8"));
  } catch {
    return null;
  }
}

export const verifyUrl = (issuer: ProofIssuer, p: MnbProof) => `${PROOF_ISSUERS[issuer].origin}/verify#p=${packProof(p)}`;

// ── Other issuers' keys, and the ids they have withdrawn ─────────────────────

type Published = { at: number; keys: PublicKeyEntry[]; withdrawn: string[] };
const cache = new Map<ProofIssuer, Published>();
async function published(issuer: ProofIssuer, f: typeof fetch): Promise<Published> {
  const hit = cache.get(issuer);
  const none: Published = hit ?? { at: 0, keys: [], withdrawn: [] };
  if (hit && Date.now() - hit.at < 600_000) return hit;
  try {
    const r = await f(`${PROOF_ISSUERS[issuer].origin}/api/proof/keys`, { signal: AbortSignal.timeout(6000), redirect: "error", headers: { accept: "application/json" } });
    if (!r.ok) return none;
    const j = (await r.json()) as { keys?: unknown; withdrawn?: unknown };
    const keys = (Array.isArray(j.keys) ? j.keys : []).filter((k): k is PublicKeyEntry =>
      !!k && typeof k === "object" && isStr((k as PublicKeyEntry).publicKeyHex) && /^[0-9a-f]{64}$/.test((k as PublicKeyEntry).publicKeyHex) && keyIdFor((k as PublicKeyEntry).publicKeyHex) === (k as PublicKeyEntry).keyId);
    const fresh = { at: Date.now(), keys, withdrawn: (Array.isArray(j.withdrawn) ? j.withdrawn : []).filter(isStr) };
    if (keys.length) cache.set(issuer, fresh);
    return fresh;
  } catch {
    return none;
  }
}
export const fetchIssuerKeys = async (issuer: ProofIssuer, f: typeof fetch = fetch): Promise<PublicKeyEntry[]> => (await published(issuer, f)).keys;
export const fetchIssuerWithdrawn = async (issuer: ProofIssuer, f: typeof fetch = fetch): Promise<string[]> => (await published(issuer, f)).withdrawn;

/** Current key first, then any retired ones, so rotating a key does not void old proofs. */
export function publicKeys(current: ProofKeyPair | null, retiredCsv: string | undefined): PublicKeyEntry[] {
  const out: PublicKeyEntry[] = current ? [{ keyId: current.keyId, publicKeyHex: current.publicKeyHex }] : [];
  for (const raw of (retiredCsv ?? "").split(",")) {
    const hex = raw.trim().toLowerCase();
    if (/^[0-9a-f]{64}$/.test(hex) && !out.some((k) => k.publicKeyHex === hex)) out.push({ keyId: keyIdFor(hex), publicKeyHex: hex });
  }
  return out;
}

import { fetchIssuerKeys, publicKeys, resolveKey, type ProofIssuer, type PublicKeyEntry } from "./mnb-proof";

/** TaxSense's proof key. See resolveKey: a key of its own if set, else derived from a secret the app already holds. */
export const taxsenseKey = () => resolveKey("taxsense", process.env.PROOF_SIGNING_SEED, [process.env.UNSUBSCRIBE_SECRET, process.env.SUPABASE_SERVICE_ROLE_KEY]);
export const taxsensePublicKeys = () => publicKeys(taxsenseKey(), process.env.PROOF_RETIRED_PUBLIC_KEYS);
export const keysFor = async (i: ProofIssuer): Promise<PublicKeyEntry[]> => (i === "taxsense" ? taxsensePublicKeys() : fetchIssuerKeys(i));

/**
 * Where to go after sign-in. `next` arrives in a link anybody can write, so
 * only a path on this site is accepted: "https://x", "//x" and "/\x" would all
 * send a person who has just signed in to somebody else's page.
 */
export function safeNext(raw: string | null | undefined, fallback = "/app"): string {
  const v = (raw ?? "").trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.length > 512 || /[\u0000-\u001f\u007f\\]/.test(v)) return fallback;
  if (v === "/login" || v.startsWith("/login?") || v.startsWith("/auth/") || v.startsWith("/api/")) return fallback;
  return v;
}

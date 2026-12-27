import type { Metadata } from "next";
import Link from "next/link";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { openInvite } from "@/lib/workspace/team";
import { ROLE_LABEL } from "@/lib/workspace/types";
import JoinButton from "./JoinButton";

export const metadata: Metadata = { title: "Join a team | TaxSense AI", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const raw = (await searchParams).token;
  const token = typeof raw === "string" ? raw : "";
  const db = supabaseAdmin();
  const inv = db && token ? await openInvite(db, token) : null;
  const sb = inv ? await supabaseServer() : null;
  const email = sb ? (await sb.auth.getUser()).data.user?.email?.toLowerCase() ?? null : null;
  const firm = inv?.workspace_configs?.name;

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-4 py-12 text-stone-900">
      {!inv || !firm ? (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight">This invitation is no longer open</h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">Invitations work once and for seven days, and a partner can withdraw them. Ask the person who invited you for a new link.</p>
          <Link href="/" className="mt-6 text-sm font-semibold text-brand-700 underline underline-offset-2">Go to TaxSense</Link>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-extrabold tracking-tight">Join {firm}</h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-600">You were invited as {ROLE_LABEL[inv.role].name}: {ROLE_LABEL[inv.role].can}. You will work in the firm&rsquo;s client book. Your own tax profile stays private to you.</p>
          {email === inv.email.toLowerCase() ? <JoinButton token={token} /> : (
            <>
              {email && <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-stone-800">You are signed in as {email}. The invitation is for {inv.email}.</p>}
              <Link href={`/login?next=${encodeURIComponent(`/team/join?token=${token}`)}`} className="mt-6 inline-block w-fit rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700">Sign in as {inv.email}</Link>
            </>
          )}
        </>
      )}
    </main>
  );
}

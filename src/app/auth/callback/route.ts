import { NextRequest, NextResponse } from "next/server";
import { safeNext } from "@/lib/auth/safeNext";
import { supabaseAdmin, supabaseServer } from "@/lib/supabase/server";
import { sendAccessRequestEmails } from "@/lib/email";
import { cancelPendingDeletionOnSignIn } from "@/lib/deletion";
import { trackLogin } from "@/lib/analytics";

export const runtime = "nodejs";

/**
 * Magic-link / OAuth code exchange for Supabase auth (Google, etc.).
 * On first-time sign-in, also records the user in access_requests and
 * fires the admin-notify + welcome emails.
 */
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const error = url.searchParams.get("error");
  const errorDesc = url.searchParams.get("error_description");

  if (error) {
    console.error("OAuth callback error:", error, errorDesc);
    const msg = errorDesc || error;
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, url.origin));
  }

  if (code) {
    const sb = await supabaseServer();
    if (sb) {
      try {
        const { data, error: exchangeError } = await sb.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          console.error("Supabase exchangeCodeForSession failed:", exchangeError.message);
          return NextResponse.redirect(
            new URL(`/login?error=${encodeURIComponent(exchangeError.message)}`, url.origin)
          );
        }

        const user = data?.user;
        const email = user?.email?.toLowerCase();
        if (user) {
          await cancelPendingDeletionOnSignIn(sb, user.id);
          await trackLogin(user.id);
        }

        if (user && email) {
          const admin = supabaseAdmin();
          if (admin) {
            const name =
              (user.user_metadata?.full_name as string | undefined) ??
              (user.user_metadata?.name as string | undefined) ??
              undefined;

            const { error: insertError } = await admin
              .from("access_requests")
              .insert({ email, name: name ?? null, source: "oauth_login" });

            if (!insertError) {
              // first time seen -> notify + welcome email
              await sendAccessRequestEmails({ email, name, source: "login" });
            }
          }
        }
      } catch (e) {
        console.error("auth callback error:", e);
      }
    }
  }

  return NextResponse.redirect(new URL(next, url.origin));
}

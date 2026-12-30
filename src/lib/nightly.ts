/** Which steps of the nightly job failed, in words. Pure, so the admin page and the email agree. */
export function failedSteps(out: Record<string, unknown>): { step: string; why: string }[] {
  const NAMES: Record<string, string> = { engine: "Tax calculation check", dbTouch: "Database", execute_pending_deletions: "Account erasure", purge_stale_intake_messages: "Clearing old chats", purge_old_product_events: "Clearing old usage data", rateLimitsPurge: "Clearing rate limits", reminders: "Deadline reminders", clientReminders: "Reminders to firms' clients", firmWeek: "Monday email to firms", reminderHistory: "Clearing old reminder history", digest: "Your daily summary", weekly: "Weekly news email", checkoutFollowups: "Unfinished payments", webhookRetries: "Webhooks", needsMigration: "Database update waiting" };
  return Object.entries(out).flatMap(([k, v]) => {
    if (k === "failed") return []; const name = NAMES[k] ?? k;
    if (k === "needsMigration") return v ? [{ step: name, why: `Run ${v} in the Supabase SQL editor. Until then reminders go out the old way and firms' clients get none.` }] : [];
    if (typeof v === "string") return /^(?:error|FAIL|\w*Error\b)/.test(v) || /opt-in column missing/.test(v) ? [{ step: name, why: v.replace(/^error:?\s*/, "").slice(0, 200) || "It failed without a reason." }] : [];
    if (v && typeof v === "object") { const o = v as { failed?: number; error?: string; status?: string; left?: number }; if (o.failed) return [{ step: name, why: `${o.failed} did not go out${o.error ? `: ${o.error}` : ""}.` }]; if (/^error/.test(o.status ?? "")) return [{ step: name, why: o.status!.slice(0, 200) }]; if (o.left) return [{ step: name, why: `${o.left} are waiting for tomorrow: the day's email allowance or the time ran out.` }]; }
    return [];
  });
}

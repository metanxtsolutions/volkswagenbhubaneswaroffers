"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth/dal";
import { getSiteSettings } from "@/lib/data/public";
import { leadEmailFrom, leadRecipients, sendTestEmail } from "@/lib/leads/notify";

/* Admin → Settings → Lead notifications. Administrators only. */

/** Sends the test email to `to` when given, otherwise to the saved lead alert recipients. */
export async function sendLeadTestEmail(to?: string): Promise<{ ok: boolean; message: string }> {
  await requireAdmin("admin");
  const address = to?.trim().toLowerCase();
  if (address && !z.email().safeParse(address).success) return { ok: false, message: "That email address is not valid." };
  const recipients = address ? [address] : leadRecipients((await getSiteSettings()).notifyEmails);
  const result = await sendTestEmail(recipients);
  if (!result.ok) return { ok: false, message: result.error };
  return { ok: true, message: `Sent from ${leadEmailFrom()} to ${recipients.join(", ")}. Check the inbox, and the spam folder if it is not there.` };
}

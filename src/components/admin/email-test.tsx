"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { AdminButton, Input } from "@/components/admin/ui";
import { sendLeadTestEmail } from "@/lib/admin/actions/email";

/** Sends a sample lead alert through Resend, to one address or to the saved recipients. */
export function EmailTest() {
  const [to, setTo] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const send = () =>
    startTransition(async () => {
      try {
        setResult(await sendLeadTestEmail(to || undefined));
      } catch {
        setResult({ ok: false, message: "The request failed. Try again in a moment." });
      }
    });

  return (
    <div className="mt-4 space-y-2 border-t border-line pt-4">
      <p className="text-sm text-muted">Send a sample alert. Leave the address empty to use the saved addresses above (save any changes first).</p>
      <div className="flex flex-wrap gap-2">
        {/* No name, so the settings form never saves it; Enter sends the test instead of submitting the form. */}
        <Input
          type="email"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              send();
            }
          }}
          placeholder="Send to (optional)"
          aria-label="Send the test email to"
          className="min-w-0 flex-1 basis-56"
        />
        <AdminButton type="button" variant="secondary" disabled={pending} onClick={send}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Send test email
        </AdminButton>
      </div>
      {result && <p role="status" className={`text-sm font-medium break-words ${result.ok ? "text-success" : "text-danger"}`}>{result.message}</p>}
    </div>
  );
}

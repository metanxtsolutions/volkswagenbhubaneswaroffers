"use client";

import { CheckCircle2, CircleAlert, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { AdminButton, Badge } from "@/components/admin/ui";
import { checkWhatsAppConnection, loadWhatsAppTemplates, submitWhatsAppTemplate } from "@/lib/admin/actions/whatsapp";
import type { ConnectionResult, TemplateStatus } from "@/lib/whatsapp/account";

const STATUS_TONES: Record<string, "neutral" | "blue" | "green" | "amber" | "red" | "teal"> = {
  APPROVED: "green",
  PENDING: "amber",
  IN_APPEAL: "amber",
  REJECTED: "red",
  PAUSED: "red",
  DISABLED: "red",
  MISSING: "neutral",
  UNKNOWN: "neutral",
};

/** Connection check and template review status for the WhatsApp API. Runs on the server; sends no messages. */
export function WhatsAppTools() {
  const [connection, setConnection] = useState<ConnectionResult | null>(null);
  const [templates, setTemplates] = useState<TemplateStatus | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const run = (key: string, task: () => Promise<void>) => {
    setBusy(key);
    startTransition(async () => {
      try {
        await task();
      } catch {
        setNotice({ ok: false, message: "The request failed. Try again in a moment." });
      } finally {
        setBusy(null);
      }
    });
  };

  const submit = (names: string[]) =>
    run(names.length > 1 ? "all" : names[0], async () => {
      const results: string[] = [];
      let ok = true;
      for (const name of names) {
        const r = await submitWhatsAppTemplate(name);
        results.push(`${name}: ${r.message}`);
        ok &&= r.ok;
        setTemplates(r.templates);
      }
      setNotice({ ok, message: results.join(" · ") });
    });

  const missing = templates?.rows.filter((r) => r.status === "MISSING").map((r) => r.name) ?? [];
  const temporaryAddress = templates && /vercel\.app|localhost/.test(templates.siteUrl);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Confirms the API key, wallet and number. Sends nothing.</p>
          <AdminButton type="button" variant="secondary" disabled={busy !== null} onClick={() => run("check", async () => setConnection(await checkWhatsAppConnection()))}>
            {busy === "check" && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Check connection
          </AdminButton>
        </div>
        {connection && (
          <div className="rounded-xl border border-line">
            <ul className="divide-y divide-line text-sm">
              {connection.checks.map((c) => (
                <li key={c.label} className="grid gap-1 px-4 py-2.5 sm:grid-cols-3 sm:gap-4">
                  <span className="flex items-center gap-2 font-semibold">
                    {c.ok ? <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="OK" /> : <CircleAlert className="size-4 shrink-0 text-danger" aria-label="Problem" />}
                    {c.label}
                  </span>
                  <span className="break-all text-muted sm:col-span-2">{c.detail}</span>
                </li>
              ))}
            </ul>
            {Object.keys(connection.details).length > 0 && (
              <details className="border-t border-line px-4 py-2.5 text-xs">
                <summary className="cursor-pointer font-semibold text-muted">Full response from {connection.api} (secrets hidden)</summary>
                <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-mist/60 p-3 whitespace-pre-wrap break-all">{JSON.stringify(connection.details, null, 2)}</pre>
              </details>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-line pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">Message templates must be approved by Meta before any message can be sent.</p>
          <div className="flex flex-wrap gap-2">
            <AdminButton type="button" variant="secondary" disabled={busy !== null} onClick={() => run("templates", async () => setTemplates(await loadWhatsAppTemplates()))}>
              {busy === "templates" && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Check templates
            </AdminButton>
            {missing.length > 0 && (
              <AdminButton type="button" disabled={busy !== null} onClick={() => submit(missing)}>
                {busy === "all" && <Loader2 className="size-4 animate-spin" aria-hidden />}
                Submit {missing.length === 1 ? "missing template" : `all ${missing.length} missing`}
              </AdminButton>
            )}
          </div>
        </div>
        {templates && (
          <>
            {temporaryAddress && (
              <p className="rounded-xl bg-[#fff4e0] px-4 py-3 text-[13px] text-[#9a5b00]">
                The team alerts&apos; &ldquo;Open lead&rdquo; button will link to {templates.siteUrl}. Submit after the live domain is set, or the team templates will need resubmitting as _v2 later.
              </p>
            )}
            {templates.error && <p className="rounded-xl bg-[#fdeceb] px-4 py-3 text-[13px] text-danger">{templates.error}</p>}
            <ul className="divide-y divide-line rounded-xl border border-line text-sm">
              {templates.rows.map((t) => (
                <li key={t.name} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0">
                    <span className="font-mono text-xs break-all">{t.name}</span>
                    {t.reason && <span className="block text-xs text-danger">Rejected: {t.reason}</span>}
                  </span>
                  <span className="flex items-center gap-3">
                    {t.category && <span className="text-xs text-muted">{t.category}</span>}
                    <Badge tone={STATUS_TONES[t.status] ?? "neutral"}>{t.status === "MISSING" ? "Not submitted" : t.status}</Badge>
                    {t.status === "MISSING" && (
                      <button type="button" disabled={busy !== null} onClick={() => submit([t.name])} className="text-xs font-semibold text-vw-blue hover:underline disabled:opacity-50">
                        {busy === t.name ? "Submitting…" : "Submit"}
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
        {notice && <p role="status" className={`text-sm font-medium break-words ${notice.ok ? "text-success" : "text-danger"}`}>{notice.message}</p>}
      </div>
    </div>
  );
}

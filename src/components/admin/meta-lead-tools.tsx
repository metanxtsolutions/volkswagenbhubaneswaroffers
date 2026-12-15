"use client";

import { CheckCircle2, CircleAlert, Loader2, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AdminButton } from "@/components/admin/ui";
import { checkMetaLeadAds, connectMetaLeadWebhook, syncMetaLeadsNow } from "@/lib/admin/actions/meta-leads";

type Check = { label: string; ok: boolean; detail: string };
type Notice = { ok: boolean; message: string };

function useTask() {
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [, startTransition] = useTransition();
  const run = (key: string, task: () => Promise<void>) => {
    setBusy(key);
    setNotice(null);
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
  return { busy, notice, setNotice, run };
}

function NoticeLine({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  return <p className={`text-sm ${notice.ok ? "text-success" : "text-danger"}`}>{notice.message}</p>;
}

/** Admin → Settings: check the Meta connection, connect the Page's lead webhook, and fetch recent leads. */
export function MetaLeadTools() {
  const router = useRouter();
  const [checks, setChecks] = useState<Check[] | null>(null);
  const { busy, notice, setNotice, run } = useTask();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <AdminButton type="button" variant="secondary" disabled={busy !== null} onClick={() => run("check", async () => setChecks(await checkMetaLeadAds()))}>
          {busy === "check" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Check connection
        </AdminButton>
        <AdminButton type="button" variant="secondary" disabled={busy !== null} onClick={() => run("connect", async () => setNotice(await connectMetaLeadWebhook()))}>
          {busy === "connect" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Connect lead webhook
        </AdminButton>
        <AdminButton
          type="button"
          variant="secondary"
          disabled={busy !== null}
          onClick={() =>
            run("sync", async () => {
              const r = await syncMetaLeadsNow(7);
              setNotice(r);
              if (r.created) router.refresh();
            })
          }
        >
          {busy === "sync" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Sync last 7 days
        </AdminButton>
      </div>
      <NoticeLine notice={notice} />
      {checks && (
        <ul className="divide-y divide-line rounded-xl border border-line text-sm">
          {checks.map((c) => (
            <li key={c.label} className="grid gap-1 px-4 py-2.5 sm:grid-cols-3 sm:gap-4">
              <span className="flex items-center gap-2 font-semibold">
                {c.ok ? <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="OK" /> : <CircleAlert className="size-4 shrink-0 text-danger" aria-label="Problem" />}
                {c.label}
              </span>
              <span className="break-words text-muted sm:col-span-2">{c.detail}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Admin → Leads header: fetch the last 3 days of Meta leads now, then reload the list. */
export function MetaLeadSyncButton() {
  const router = useRouter();
  const { busy, notice, setNotice, run } = useTask();
  return (
    <div className="flex flex-col items-end gap-1">
      <AdminButton
        type="button"
        variant="secondary"
        disabled={busy !== null}
        onClick={() =>
          run("sync", async () => {
            const r = await syncMetaLeadsNow(3);
            setNotice(r);
            if (r.created) router.refresh();
          })
        }
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
        Sync from Meta
      </AdminButton>
      {notice && <span className={`max-w-sm text-right text-xs ${notice.ok ? "text-muted" : "text-danger"}`}>{notice.message}</span>}
    </div>
  );
}

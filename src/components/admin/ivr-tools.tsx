"use client";

import { CheckCircle2, CircleAlert, Loader2, PhoneOutgoing, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import { AdminButton, Input } from "@/components/admin/ui";
import { checkIvrConnection, createLeadsForOlderCalls, placeIvrCall, syncIvrNow, syncIvrSince, type IvrCheck } from "@/lib/admin/actions/ivr";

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

/** yyyy-MM-dd in India time, `days` days before today. */
const istDay = (daysBack = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(Date.now() - daysBack * 86_400_000));

/** Admin → Settings → IVR calls: check both IVR provider accounts, pull in the last week of calls, or backfill from a date. */
export function IvrTools() {
  const router = useRouter();
  const [checks, setChecks] = useState<IvrCheck[] | null>(null);
  const [since, setSince] = useState(() => istDay(30));
  const { busy, notice, setNotice, run } = useTask();
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <AdminButton type="button" variant="secondary" disabled={busy !== null} onClick={() => run("check", async () => setChecks(await checkIvrConnection()))}>
          {busy === "check" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Check connection
        </AdminButton>
        <AdminButton
          type="button"
          variant="secondary"
          disabled={busy !== null}
          onClick={() =>
            run("sync", async () => {
              const r = await syncIvrNow(7);
              setNotice(r);
              if (r.created) router.refresh();
            })
          }
        >
          {busy === "sync" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Sync last 7 days
        </AdminButton>
      </div>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run("since", async () => {
            const r = await syncIvrSince(since);
            setNotice(r);
            if (r.created) router.refresh();
          });
        }}
      >
        <label className="text-sm">
          <span className="mb-1 block text-xs font-semibold">Sync every call since</span>
          <Input type="date" value={since} min={istDay(365)} max={istDay()} onChange={(e) => setSince(e.target.value)} required className="w-44" />
        </label>
        <AdminButton type="submit" variant="secondary" disabled={busy !== null || !since}>
          {busy === "since" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Sync from date
        </AdminButton>
        <p className="basis-full text-xs text-muted">
          For calls from before the site was connected. Calls already here are skipped. Calls older than a week join the caller&apos;s existing lead,
          if any, but don&apos;t create new leads or send alerts.
        </p>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        <AdminButton
          type="button"
          variant="secondary"
          disabled={busy !== null}
          onClick={() =>
            run("leads", async () => {
              const r = await createLeadsForOlderCalls();
              setNotice(r);
              if (r.created) router.refresh();
            })
          }
        >
          {busy === "leads" && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Create leads for older calls
        </AdminButton>
        <p className="basis-full text-xs text-muted">
          Gives every call without a lead one, as if it had been seen at the time: a caller&apos;s first call creates a lead dated at that call
          (with an ID from that month), later calls within 30 days join it. Sends no messages. Calls that already have a lead are left as they are.
        </p>
      </div>
      {notice && <p className={`text-sm ${notice.ok ? "text-success" : "text-danger"}`}>{notice.message}</p>}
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

/** Admin → Calls header: fetch today's calls now. */
export function IvrSyncButton() {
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
            const r = await syncIvrNow(2);
            setNotice(r);
            router.refresh();
          })
        }
      >
        {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
        Sync now
      </AdminButton>
      {notice && <span className={`max-w-md text-right text-xs ${notice.ok ? "text-muted" : "text-danger"}`}>{notice.message}</span>}
    </div>
  );
}

/** Lead page: the IVR rings the team member's phone, then the customer. */
export function IvrCallForm({ leadId, agentPhone, lineLabel }: { leadId: string; agentPhone: string; lineLabel: string }) {
  const [state, action, pending] = useActionState(placeIvrCall, {});
  return (
    <form action={action} className="space-y-3 text-sm">
      <input type="hidden" name="leadId" value={leadId} />
      <p className="text-muted">
        The {lineLabel} IVR rings your phone first, then connects the customer. They see the IVR number, and the call is recorded.
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-40 flex-1">
          <span className="mb-1 block text-xs font-semibold">Your mobile</span>
          <Input name="agentPhone" defaultValue={agentPhone} inputMode="tel" placeholder="98300 12345" required />
        </label>
        <AdminButton type="submit" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <PhoneOutgoing className="size-4" aria-hidden />}
          Call via IVR
        </AdminButton>
      </div>
      {state.at && <p role="status" className={state.ok ? "text-success" : "text-danger"}>{state.ok ? state.message : state.error}</p>}
    </form>
  );
}

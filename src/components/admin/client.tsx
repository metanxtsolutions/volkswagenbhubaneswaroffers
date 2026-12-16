"use client";

import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type ActionState = { ok?: boolean; error?: string; message?: string; at?: number };

/** Form wrapper that runs a server action and shows a save status bar. */
export function AdminForm({
  action,
  children,
  submitLabel = "Save changes",
  className,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel?: string;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const [dismissed, setDismissed] = useState<number | undefined>();
  useEffect(() => {
    if (!state.at) return;
    const t = setTimeout(() => setDismissed(state.at), 4000);
    return () => clearTimeout(t);
  }, [state.at]);
  const visible = Boolean(state.at && state.at !== dismissed);

  return (
    <form action={formAction} className={cn("space-y-6", className)}>
      {children}
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-4 border-t border-line bg-white/95 px-4 py-4 backdrop-blur sm:-mx-8 sm:px-8">
        <p role="status" className={cn("text-sm font-semibold transition-opacity", visible ? "opacity-100" : "opacity-0", state.ok ? "text-success" : "text-danger")}>
          {state.ok ? state.message ?? "Saved" : state.error}
        </p>
        <button type="submit" disabled={pending} className="inline-flex h-11 items-center gap-2 rounded-lg bg-vw-blue px-6 text-sm font-semibold text-white hover:bg-[#00173d] disabled:opacity-60">
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

type RepeaterField = { key: string; label: string; type?: "text" | "textarea" | "color" | "image"; placeholder?: string; width?: string };

/** Editable list of objects, serialised as JSON into a hidden input named `name`. */
export function Repeater({
  name,
  fields,
  initial,
  addLabel = "Add row",
}: {
  name: string;
  fields: RepeaterField[];
  initial: Record<string, string>[];
  addLabel?: string;
}) {
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, ""]));
  const [rows, setRows] = useState<Record<string, string>[]>(initial.length ? initial : []);
  const update = (i: number, k: string, v: string) => setRows((r) => r.map((row, n) => (n === i ? { ...row, [k]: v } : row)));
  const move = (i: number, d: number) =>
    setRows((r) => {
      const j = i + d;
      if (j < 0 || j >= r.length) return r;
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="flex gap-2 rounded-xl border border-line bg-mist/40 p-3">
            <div className="grid flex-1 gap-2 sm:grid-cols-12">
              {fields.map((f) => (
                <label key={f.key} className={cn("block", f.width ?? (f.type === "textarea" ? "sm:col-span-12" : "sm:col-span-6"))}>
                  <span className="mb-1 block text-[11px] font-semibold text-muted">{f.label}</span>
                  {f.type === "textarea" ? (
                    <textarea value={row[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} rows={3} placeholder={f.placeholder} className="block w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
                  ) : f.type === "color" ? (
                    <span className="flex gap-2">
                      <input type="color" value={row[f.key] || "#cccccc"} onChange={(e) => update(i, f.key, e.target.value)} className="h-9 w-12 rounded border border-line" />
                      <input value={row[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} placeholder="#RRGGBB" className="block w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
                    </span>
                  ) : f.type === "image" ? (
                    <ImageInput value={row[f.key] ?? ""} onChange={(v) => update(i, f.key, v)} />
                  ) : (
                    <input value={row[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} placeholder={f.placeholder} className="block w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
                  )}
                </label>
              ))}
            </div>
            <div className="flex flex-col gap-1">
              <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="grid size-8 place-items-center rounded-md hover:bg-white"><ArrowUp className="size-4" /></button>
              <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="grid size-8 place-items-center rounded-md hover:bg-white"><ArrowDown className="size-4" /></button>
              <button type="button" aria-label="Remove" onClick={() => setRows((r) => r.filter((_, n) => n !== i))} className="grid size-8 place-items-center rounded-md text-danger hover:bg-white"><Trash2 className="size-4" /></button>
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setRows((r) => [...r, blank()])} className="mt-3 inline-flex items-center gap-2 rounded-lg border border-dashed border-line px-4 py-2 text-sm font-semibold text-vw-blue hover:border-vw-blue">
        <Plus className="size-4" /> {addLabel}
      </button>
    </div>
  );
}

function ImageInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
      onChange(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="block">
      <span className="flex gap-2">
        {value && (
          <span className="relative size-9 shrink-0 overflow-hidden rounded border border-line bg-mist">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary URLs */}
            <img src={value} alt="" className="size-full object-cover" />
          </span>
        )}
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://… or upload" className="block w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" />
        <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold hover:border-vw-blue">
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />} Upload
        </button>
      </span>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </span>
  );
}

/** Single image field (URL or upload) bound to a named form input. */
export function ImageField({ name, initial }: { name: string; initial?: string | null }) {
  const [value, setValue] = useState(initial ?? "");
  return (
    <>
      <input type="hidden" name={name} value={value} />
      <ImageInput value={value} onChange={setValue} />
      {value && (
        <span className="relative mt-3 block aspect-[16/9] w-full max-w-sm overflow-hidden rounded-lg border border-line bg-mist">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of arbitrary URLs */}
          <img src={value} alt="Preview" className="size-full object-cover" />
        </span>
      )}
    </>
  );
}

/** Submit button that asks for confirmation (used for deletes). */
export function ConfirmButton({ children, message = "Are you sure? This cannot be undone.", className }: { children: ReactNode; message?: string; className?: string }) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className={cn("inline-flex h-10 items-center gap-2 rounded-lg border border-danger/30 px-4 text-sm font-semibold text-danger hover:bg-danger/5", className)}
    >
      {children}
    </button>
  );
}

/** Ordered on/off list used by the homepage section manager. */
export function SectionOrder({
  name,
  initial,
  labels,
}: {
  name: string;
  initial: { key: string; enabled: boolean; eyebrow?: string; title?: string; subtitle?: string }[];
  labels: Record<string, string>;
}) {
  const [rows, setRows] = useState(initial);
  const move = (i: number, d: number) =>
    setRows((r) => {
      const j = i + d;
      if (j < 0 || j >= r.length) return r;
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows((r) => r.map((x, n) => (n === i ? { ...x, ...patch } : x)));

  return (
    <div className="space-y-3">
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      {rows.map((s, i) => (
        <div key={s.key} className={cn("rounded-xl border p-4", s.enabled ? "border-line bg-white" : "border-dashed border-line bg-mist/50")}>
          <div className="flex items-center gap-3">
            <span className="w-6 text-center text-xs font-bold text-muted">{i + 1}</span>
            <label className="flex flex-1 items-center gap-3 font-semibold">
              <input type="checkbox" checked={s.enabled} onChange={(e) => set(i, { enabled: e.target.checked })} className="size-4 accent-vw-blue" />
              {labels[s.key] ?? s.key}
            </label>
            <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="grid size-8 place-items-center rounded-md hover:bg-mist"><ArrowUp className="size-4" /></button>
            <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="grid size-8 place-items-center rounded-md hover:bg-mist"><ArrowDown className="size-4" /></button>
          </div>
          {s.key !== "hero" && s.key !== "quickActions" && (
            <div className="mt-3 grid gap-2 pl-9 sm:grid-cols-3">
              <input value={s.eyebrow ?? ""} onChange={(e) => set(i, { eyebrow: e.target.value })} placeholder="Eyebrow" className="rounded-lg border border-line px-3 py-2 text-sm" />
              <input value={s.title ?? ""} onChange={(e) => set(i, { title: e.target.value })} placeholder="Heading" className="rounded-lg border border-line px-3 py-2 text-sm" />
              <input value={s.subtitle ?? ""} onChange={(e) => set(i, { subtitle: e.target.value })} placeholder="Subheading (optional)" className="rounded-lg border border-line px-3 py-2 text-sm" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

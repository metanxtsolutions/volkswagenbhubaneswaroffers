import "server-only";
import type { z } from "zod";

export type ActionState = { ok?: boolean; error?: string; message?: string; at?: number };

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const optStr = (fd: FormData, k: string) => str(fd, k) || null;
export const bool = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
export const int = (fd: FormData, k: string, fallback: number | null = null) => {
  const v = str(fd, k).replace(/[,\s₹]/g, "");
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n) : fallback;
};
export const lines = (fd: FormData, k: string) =>
  str(fd, k)
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
export const multi = (fd: FormData, k: string) => fd.getAll(k).map(String).filter(Boolean);
export const date = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
};

export function json<T>(fd: FormData, k: string, schema: z.ZodType<T>, fallback: T): T {
  const raw = str(fd, k);
  if (!raw) return fallback;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

/** Removes empty rows from repeater data. */
export function compact<T extends Record<string, unknown>>(rows: T[]) {
  return rows.filter((r) => Object.values(r).some((v) => typeof v === "string" && v.trim()));
}

export const ok = (message = "Saved"): ActionState => ({ ok: true, message, at: Date.now() });
export const fail = (error: string): ActionState => ({ ok: false, error, at: Date.now() });

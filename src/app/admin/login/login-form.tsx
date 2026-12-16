"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { login } from "@/lib/admin/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Email</span>
        <input name="email" type="email" autoComplete="username" required className="h-11 w-full rounded-lg border border-line px-3 outline-none focus:border-vw-cyan" />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className="h-11 w-full rounded-lg border border-line px-3 outline-none focus:border-vw-cyan" />
      </label>
      {state.error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm font-medium text-danger">{state.error}</p>}
      <button disabled={pending} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-vw-blue font-semibold text-white hover:bg-[#00173d] disabled:opacity-60">
        {pending && <Loader2 className="size-4 animate-spin" />} Sign in
      </button>
    </form>
  );
}

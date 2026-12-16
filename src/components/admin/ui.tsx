import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AdminHeader({ title, subtitle, actions, back }: { title: string; subtitle?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {back && <Link href={back.href} className="mb-2 inline-block text-sm font-semibold text-vw-blue hover:underline">← {back.label}</Link>}
        <h1 className="font-display text-3xl font-extrabold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, description, children, className }: { title?: string; description?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-white p-6", className)}>
      {title && <h2 className="font-display text-lg font-bold">{title}</h2>}
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className={cn(title && "mt-5")}>{children}</div>
    </section>
  );
}

const inputCls = "block w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm outline-none transition-colors focus:border-vw-cyan";

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Input({ className, ...rest }: ComponentProps<"input">) {
  return <input className={cn(inputCls, className)} {...rest} />;
}

export function Textarea({ className, rows = 4, ...rest }: ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cn(inputCls, "leading-6", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: ComponentProps<"select">) {
  return (
    <select className={cn(inputCls, "pr-8", className)} {...rest}>
      {children}
    </select>
  );
}

export function Checkbox({ label, hint, ...rest }: ComponentProps<"input"> & { label: string; hint?: string }) {
  return (
    <label className="flex items-start gap-3 text-sm">
      <input type="checkbox" className="mt-0.5 size-4 accent-vw-blue" {...rest} />
      <span>
        <span className="font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "blue" | "green" | "amber" | "red" | "teal" }) {
  const tones = {
    neutral: "bg-mist text-ink/70",
    blue: "bg-vw-blue/10 text-vw-blue",
    green: "bg-[#e6f4ec] text-success",
    amber: "bg-[#fff4e0] text-[#9a5b00]",
    red: "bg-[#fdeceb] text-danger",
    teal: "bg-[#e3f6f4] text-[#006b63]",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap", tones[tone])}>{children}</span>;
}

export function AdminButton({ variant = "primary", className, ...rest }: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "danger" }) {
  const v = {
    primary: "bg-vw-blue text-white hover:bg-[#00173d]",
    secondary: "border border-line bg-white text-ink hover:border-ink/30",
    danger: "bg-danger text-white hover:brightness-95",
  }[variant];
  return <button className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:opacity-60", v, className)} {...rest} />;
}

export function AdminLink({ variant = "primary", className, ...rest }: ComponentProps<typeof Link> & { variant?: "primary" | "secondary" }) {
  const v = variant === "primary" ? "bg-vw-blue text-white hover:bg-[#00173d]" : "border border-line bg-white text-ink hover:border-ink/30";
  return <Link className={cn("inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors", v, className)} {...rest} />;
}

export function Table({ head, children }: { head: ReactNode[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line bg-mist/60 text-[11px] tracking-wide text-muted uppercase">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center text-sm text-muted">{children}</div>;
}

/**
 * An integration that is in the code but not switched on yet (WhatsApp, IVR, Meta lead ads). Neutral, not an error:
 * leads save and email as normal without it.
 */
export function NotSetUp({ what, children }: { what: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-mist/60 px-4 py-3 text-[13px]">
      <p className="font-semibold">
        <span className="mr-2 inline-block rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-muted ring-1 ring-line">Not set up yet</span>
        {what}
      </p>
      <div className="mt-1.5 text-muted">{children}</div>
    </div>
  );
}

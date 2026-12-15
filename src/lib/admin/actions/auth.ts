"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, destroySession } from "@/lib/auth/session";

type LoginState = { error?: string };

// Simple in-memory throttle per IP; complements the slow bcrypt hash.
const attempts = new Map<string, { n: number; until: number }>();

export async function login(_prev: LoginState, fd: FormData): Promise<LoginState> {
  const ip = ((await headers()).get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const rec = attempts.get(ip);
  if (rec && rec.n >= 8 && rec.until > Date.now()) return { error: "Too many attempts. Try again in 15 minutes." };

  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = String(fd.get("next") ?? "");
  const [user] = email ? await db.select().from(users).where(eq(users.email, email)).limit(1) : [];
  const valid = user && user.active ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!valid || !user) {
    attempts.set(ip, { n: (rec && rec.until > Date.now() ? rec.n : 0) + 1, until: Date.now() + 15 * 60_000 });
    return { error: "Incorrect email or password." };
  }
  attempts.delete(ip);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession({ uid: user.id, role: user.role, name: user.name, email: user.email });
  redirect(next.startsWith("/admin") ? next : "/admin");
}

export async function logout() {
  await destroySession();
  redirect("/admin/login");
}

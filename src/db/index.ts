import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and configure it.");
}

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { __oslSql?: ReturnType<typeof postgres> };

const sql =
  globalForDb.__oslSql ??
  postgres(url, {
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    // Supabase/Neon poolers (transaction mode) do not support prepared statements.
    prepare: process.env.DATABASE_PREPARE === "true",
    ssl: url.includes("localhost") || url.includes("127.0.0.1") ? false : "require",
  });

if (process.env.NODE_ENV !== "production") globalForDb.__oslSql = sql;

export const db = drizzle(sql, { schema });
export { schema };

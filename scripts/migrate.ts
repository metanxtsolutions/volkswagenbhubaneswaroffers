import { migrate } from "drizzle-orm/postgres-js/migrator";
import { createClient } from "./db-client";

async function main() {
  const { sql, db } = createClient();
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("✓ Database migrated");
  await sql.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import "./env";
import fs from "node:fs";
import path from "node:path";
import { closeDb, sql } from "../src/lib/db";
import { ensureBucket } from "../src/lib/storage";

/** Applies every file in supabase/migrations once, in name order, and makes sure the storage bucket exists. */
async function main() {
  const dir = path.join(process.cwd(), "supabase", "migrations");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

  await sql`create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`;
  await sql`alter table schema_migrations enable row level security`;
  const done = new Set((await sql<{ name: string }[]>`select name from schema_migrations`).map((r) => r.name));

  let applied = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    process.stdout.write(`Applying ${file} ... `);
    await sql.begin(async (tx) => {
      await tx.unsafe(fs.readFileSync(path.join(dir, file), "utf8"));
      await tx`insert into schema_migrations (name) values (${file})`;
    });
    console.log("done");
    applied++;
  }
  console.log(applied ? `Database is up to date (${applied} applied).` : "Database is already up to date.");

  const storage = await ensureBucket();
  console.log(storage === "supabase" ? "Storage bucket is ready." : "Supabase Storage is not configured, so uploads will use the local data/uploads folder.");
}

main()
  .catch((err) => {
    console.error("\nMigration failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(closeDb);

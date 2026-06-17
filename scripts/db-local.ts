/**
 * Build the embedded dev database (PGlite) from scratch:
 * roles/auth stubs → migrations → seeded dataset. Run: pnpm db:local
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { buildAll } from "./generate";
import { applyMigrations, insertDataset, printCounts, type Exec } from "./lib/load";

const PGLITE_DIR = process.env.PGLITE_DIR ?? ".pglite";

// Supabase-compatible stubs so RLS policies referencing roles/auth.uid() apply cleanly
const PRELUDE = `
do $$ begin
  if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
  if not exists (select from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select from pg_roles where rolname = 'service_role') then create role service_role; end if;
end $$;
create schema if not exists auth;
create or replace function auth.uid() returns uuid language sql stable as 'select null::uuid';
`;

async function main() {
  fs.rmSync(PGLITE_DIR, { recursive: true, force: true });
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite(PGLITE_DIR);

  const db: Exec = {
    query: (sql, params) => pg.query(sql, params as unknown[] | undefined),
    exec: (sql) => pg.exec(sql),
  };

  await pg.exec(PRELUDE);
  await applyMigrations(db, path.join(process.cwd(), "supabase", "migrations"));

  console.log("generating dataset…");
  const ds = buildAll();
  await insertDataset(db, ds);

  console.log("\nfinal counts:");
  await printCounts(db, Object.keys(ds));
  await pg.close();
  console.log(`\nembedded DB ready at ${PGLITE_DIR} (DB_MODE=pglite)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

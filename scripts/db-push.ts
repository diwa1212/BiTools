/**
 * Push schema + seeded dataset to the remote Supabase Postgres (DATABASE_URL).
 * DESTRUCTIVE for the listed tables (delete + reload). Run from a machine that
 * can reach Supabase: pnpm db:push
 */
import { buildAll } from "./generate";
import {
  applyMigrations,
  insertDataset,
  loadEnvLocal,
  printCounts,
  type Exec,
} from "./lib/load";
import * as path from "node:path";

async function main() {
  loadEnvLocal();
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL missing — set it in .env.local");
    process.exit(1);
  }
  const { Client } = await import("pg");
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  console.log("connected to remote Postgres");

  const db: Exec = {
    query: async (sql, params) => (await client.query(sql, params as unknown[] | undefined)).rows,
  };

  await applyMigrations(db, path.join(process.cwd(), "supabase", "migrations"));

  console.log("generating dataset (seed: fixed)…");
  const ds = buildAll();
  await insertDataset(db, ds, { batchSize: 400 });

  console.log("\nfinal counts:");
  await printCounts(db, Object.keys(ds));
  await client.end();
  console.log("\nSupabase is seeded. Set DB_MODE=remote to use it.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

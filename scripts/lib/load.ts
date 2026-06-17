import * as fs from "node:fs";
import * as path from "node:path";
import type { Dataset } from "../generate";

export interface Exec {
  /** parameterized query */
  query(sql: string, params?: unknown[]): Promise<unknown>;
  /** multi-statement script (falls back to query when absent) */
  exec?(sql: string): Promise<unknown>;
}

export async function applyMigrations(db: Exec, migrationsDir: string): Promise<void> {
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const f of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, f), "utf8");
    if (db.exec) await db.exec(sql);
    else await db.query(sql);
    console.log(`migration applied: ${f}`);
  }
}

export async function insertDataset(
  db: Exec,
  ds: Dataset,
  opts: { batchSize?: number } = {},
): Promise<void> {
  const batchSize = opts.batchSize ?? 500;
  for (const [table, { columns, rows }] of Object.entries(ds)) {
    await db.query(`delete from ${table}`);
    const colSql = columns.join(", ");
    for (let i = 0; i < rows.length; i += batchSize) {
      const chunk = rows.slice(i, i + batchSize);
      const params: unknown[] = [];
      const tuples = chunk
        .map((row) => {
          const ph = row.map((v) => {
            params.push(v);
            return `$${params.length}`;
          });
          return `(${ph.join(",")})`;
        })
        .join(",");
      await db.query(`insert into ${table} (${colSql}) values ${tuples}`, params);
    }
    console.log(`${table.padEnd(26)} ${String(rows.length).padStart(8)} rows loaded`);
  }
}

export async function printCounts(db: Exec, tables: string[]): Promise<void> {
  for (const t of tables) {
    const res = (await db.query(`select count(*) as n from ${t}`)) as
      | { rows?: { n: string }[] }
      | { n: string }[];
    const rows = Array.isArray(res) ? res : (res.rows ?? []);
    console.log(`${t.padEnd(26)} ${rows[0]?.n ?? "?"}`);
  }
}

/** Minimal .env.local loader for scripts (next dev loads it automatically; tsx does not). */
export function loadEnvLocal(file = ".env.local"): void {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && m[1] && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2];
    }
  }
}

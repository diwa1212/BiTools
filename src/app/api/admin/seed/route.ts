/**
 * DEMO-WEEK ONLY: stepwise remote seeding, triggered after deploy because the
 * build sandbox cannot reach Supabase. Guarded by SEED_TOKEN env. Remove after demo.
 */
import { NextRequest, NextResponse } from "next/server";
import { buildAll, type Dataset } from "../../../../../scripts/generate";
import { getDb } from "@/lib/db";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

let cached: Dataset | null = null;
function dataset(): Dataset {
  if (!cached) cached = buildAll();
  return cached;
}

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("key");
  if (!process.env.SEED_TOKEN || token !== process.env.SEED_TOKEN) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Bad key" } }, { status: 403 });
  }
  const ds = dataset();
  const tables = Object.keys(ds);
  const stepParam = req.nextUrl.searchParams.get("step");

  if (stepParam === null) {
    return NextResponse.json({ tables: tables.map((t, i) => ({ step: i, table: t, rows: ds[t]!.rows.length })) });
  }
  const step = Number(stepParam);
  const table = tables[step];
  if (!table) {
    return NextResponse.json({ error: { code: "BAD_STEP", message: `step 0-${tables.length - 1}` } }, { status: 400 });
  }

  const { columns, rows } = ds[table]!;
  const db = await getDb();
  await db.query(`delete from ${table}`);
  const colSql = columns.join(", ");
  const batchSize = 500;
  for (let i = 0; i < rows.length; i += batchSize) {
    const chunk = rows.slice(i, i + batchSize);
    const params: unknown[] = [];
    const tuples = chunk
      .map((row) => `(${row.map((v) => {
        params.push(v);
        return `$${params.length}`;
      }).join(",")})`)
      .join(",");
    await db.query(`insert into ${table} (${colSql}) values ${tuples}`, params);
  }
  return NextResponse.json({ step, table, rows: rows.length, next: step + 1 < tables.length ? step + 1 : null });
}

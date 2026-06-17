import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = await getDb();
    const tables = [
      "dim_date",
      "fact_production_daily",
      "fact_finance_daily",
      "fact_stock_daily",
      "fact_inspection",
      "fact_attendance_daily",
      "fact_tickets_daily",
    ];
    const counts: Record<string, number> = {};
    for (const t of tables) {
      try {
        const rows = await db.query<{ n: string }>(`select count(*) as n from ${t}`);
        counts[t] = Number(rows[0]?.n ?? 0);
      } catch {
        counts[t] = -1; // table missing
      }
    }
    return NextResponse.json({
      ok: Object.values(counts).every((n) => n > 0),
      dbMode: process.env.DB_MODE ?? "remote",
      counts,
    });
  } catch (err) {
    console.error("[health]", err);
    return NextResponse.json(
      { ok: false, error: { code: "DB_UNAVAILABLE", message: "Database not reachable." } },
      { status: 503 },
    );
  }
}

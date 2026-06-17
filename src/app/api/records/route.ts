import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRecords } from "@/semantics/catalog";
import { runRecordsQuery, SemanticError } from "@/lib/run-query";
import { clientKey, rateLimited } from "@/lib/rate-limit";

const schema = z.object({
  recordsId: z.string().min(1).max(64),
  filters: z
    .array(
      z.object({
        dimension: z.string().min(1).max(64),
        op: z.enum(["eq", "in"]),
        values: z.array(z.union([z.string().max(200), z.number()])).min(1).max(50),
      }),
    )
    .max(8)
    .optional(),
  period: z
    .object({
      start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    })
    .optional(),
  limit: z.number().int().positive().max(500).optional(),
  offset: z.number().int().min(0).max(50_000).optional(),
});

export async function POST(req: NextRequest) {
  if (rateLimited(`r:${clientKey(req)}`, 60)) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests — please slow down." } },
      { status: 429 },
    );
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { code: "BAD_JSON", message: "Request body must be JSON." } },
      { status: 400 },
    );
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_SPEC", message: parsed.error.issues[0]?.message ?? "Invalid request" } },
      { status: 400 },
    );
  }
  const def = getRecords(parsed.data.recordsId);
  if (!def) {
    return NextResponse.json(
      { error: { code: "INVALID_RECORDS", message: "Unknown records view." } },
      { status: 422 },
    );
  }
  try {
    const rows = await runRecordsQuery(parsed.data.recordsId, parsed.data, {
      persona: req.cookies.get("elitia-persona")?.value,
    });
    return NextResponse.json({
      rows,
      columns: def.records.columns,
      label: def.records.label,
    });
  } catch (err) {
    if (err instanceof SemanticError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: 422 });
    }
    console.error("[records] failed", err);
    return NextResponse.json(
      { error: { code: "QUERY_FAILED", message: "The query could not be completed." } },
      { status: 500 },
    );
  }
}

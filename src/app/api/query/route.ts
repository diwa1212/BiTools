import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runSemanticQuery, SemanticError } from "@/lib/run-query";
import { clientKey, rateLimited } from "@/lib/rate-limit";
import type { QueryResult } from "@/semantics/types";

const filterSchema = z.object({
  dimension: z.string().min(1).max(64),
  op: z.enum(["eq", "in", "gte", "lte"]),
  values: z.array(z.union([z.string().max(200), z.number()])).min(1).max(50),
});

const querySchema = z.object({
  metrics: z.array(z.string().min(1).max(64)).min(1).max(8),
  dimensions: z.array(z.string().min(1).max(64)).max(3).optional(),
  filters: z.array(filterSchema).max(8).optional(),
  period: z
    .object({
      start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    })
    .optional(),
  grain: z.enum(["day", "month", "quarter", "fy"]).nullish(),
  compare: z.enum(["ly", "target", "both"]).nullish(),
  sort: z.object({ by: z.string().max(64), dir: z.enum(["asc", "desc"]) }).nullish(),
  limit: z.number().int().positive().max(5000).optional(),
});

const bodySchema = z.union([querySchema, z.object({ batch: z.array(querySchema).min(1).max(8) })]);

type QueryOutcome = QueryResult | { error: { code: string; message: string } };

async function runOne(spec: z.infer<typeof querySchema>, persona?: string): Promise<QueryOutcome> {
  try {
    return await runSemanticQuery(spec, { persona });
  } catch (err) {
    if (err instanceof SemanticError) {
      return { error: { code: err.code, message: err.message } };
    }
    console.error("[query] failed", err);
    return { error: { code: "QUERY_FAILED", message: "The query could not be completed." } };
  }
}

export async function POST(req: NextRequest) {
  if (rateLimited(`q:${clientKey(req)}`, 120)) {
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

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_SPEC", message: parsed.error.issues[0]?.message ?? "Invalid query" } },
      { status: 400 },
    );
  }

  const started = Date.now();
  const persona = req.cookies.get("elitia-persona")?.value;
  if ("batch" in parsed.data) {
    const results = await Promise.all(parsed.data.batch.map((s) => runOne(s, persona)));
    logDev(`batch[${parsed.data.batch.length}]`, started);
    return NextResponse.json({ results });
  }

  const result = await runOne(parsed.data, persona);
  logDev(parsed.data.metrics.join(","), started);
  if ("error" in result) {
    const status = result.error.code === "QUERY_FAILED" ? 500 : 422;
    return NextResponse.json(result, { status });
  }
  return NextResponse.json(result);
}

function logDev(label: string, started: number) {
  if (process.env.NODE_ENV !== "production") {
    console.log(`[query] ${label} ${Date.now() - started}ms`);
  }
}

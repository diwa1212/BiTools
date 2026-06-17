import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { explainChange } from "@/lib/insights/explain-change";
import { clientKey, rateLimited } from "@/lib/rate-limit";

const periodSchema = z.object({
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const schema = z.object({
  metricId: z.string().max(64),
  periodA: periodSchema,
  periodB: periodSchema,
  filters: z
    .array(z.object({ dimension: z.string().max(64), op: z.enum(["eq", "in"]), values: z.array(z.string().max(200)).min(1).max(20) }))
    .max(5)
    .optional(),
});

export async function POST(req: NextRequest) {
  if (rateLimited(`ex:${clientKey(req)}`, 20)) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many requests — please slow down." } },
      { status: 429 },
    );
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "INVALID_REQUEST", message: parsed.error.issues[0]?.message ?? "Invalid request" } },
      { status: 400 },
    );
  }
  try {
    const result = await explainChange(parsed.data, { persona: req.cookies.get("elitia-persona")?.value });
    return NextResponse.json(result);
  } catch (err) {
    console.error("[ai/explain]", err);
    return NextResponse.json(
      { error: { code: "EXPLAIN_FAILED", message: "Could not compute the change analysis." } },
      { status: 422 },
    );
  }
}

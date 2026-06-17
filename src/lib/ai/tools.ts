/**
 * AI tool belt — the ONLY way the model touches data (iron rule 2).
 * Schemas mirror the public query API; everything validates against the catalog.
 *
 * Resilience: each execute CATCHES its own errors and returns `{ error }` to the model
 * (instead of throwing) so a single bad tool call — e.g. an invalid filter dimension —
 * lets the model read the message and self-correct within maxSteps, rather than crashing
 * the whole answer back to the offline fallback.
 */
import { tool } from "ai";
import { z } from "zod";
import { runRecordsQuery, runSemanticQuery } from "@/lib/run-query";
import { explainChange } from "@/lib/insights/explain-change";
import type { QueryResult, QuerySpec } from "@/semantics/types";

const periodSchema = z.object({
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const filterSchema = z.object({
  dimension: z.string().max(64),
  op: z.enum(["eq", "in"]),
  values: z.array(z.string().max(200)).min(1).max(20),
});

export type ChartHint = "trend" | "bar" | "pareto";

export interface AskCapture {
  querySpecs: QuerySpec[];
  lastResult: QueryResult | null;
  toolNames: string[];
  /** chart kind the model asked for on the last query_metrics call (drives the answer chart) */
  chart?: ChartHint;
}

const errMsg = (e: unknown) => (e instanceof Error ? e.message : "tool failed");

export function buildTools(capture: AskCapture, persona?: string) {
  return {
    query_metrics: tool({
      description:
        "Run a semantic query: one or more metric ids, optional dimension breakdown, optional time grain for trends. " +
        "Set `chart` to control how the answer is visualised: 'trend' for time series (also set grain), " +
        "'bar' for a breakdown by one dimension, 'pareto' for a ranked breakdown with cumulative share. " +
        "Use ONLY metric and dimension ids that appear in the catalog. Returns rows with formatted-ready numbers.",
      parameters: z.object({
        // Every optional is .nullable() too: tool-calling models routinely emit
        // explicit `null` (our own prompt examples show `grain:null`), which a
        // bare .optional() would reject and bounce the whole call to the fallback.
        metrics: z.array(z.string().max(64)).min(1).max(4),
        dimensions: z.array(z.string().max(64)).max(2).nullable().optional(),
        filters: z.array(filterSchema).max(5).nullable().optional(),
        period: periodSchema.nullable().optional(),
        grain: z.enum(["day", "month", "quarter", "fy"]).nullable().optional(),
        compare: z.enum(["ly", "target", "both"]).nullable().optional(),
        limit: z.number().int().positive().max(100).nullable().optional(),
        chart: z.enum(["trend", "bar", "pareto"]).nullable().optional().describe("how to visualise the answer"),
      }),
      execute: async ({ chart, ...spec }) => {
        try {
          // Normalise null → undefined so the query layer sees clean optionals.
          const clean = {
            metrics: spec.metrics,
            dimensions: spec.dimensions ?? undefined,
            filters: spec.filters ?? undefined,
            period: spec.period ?? undefined,
            grain: spec.grain ?? undefined,
            compare: spec.compare ?? undefined,
            limit: spec.limit ?? undefined,
          } as QuerySpec;
          const result = await runSemanticQuery(clean, { persona });
          capture.querySpecs.push(result.querySpec);
          capture.lastResult = result;
          capture.chart = chart ?? (clean.grain ? "trend" : clean.dimensions?.length ? "bar" : undefined);
          capture.toolNames.push("query_metrics");
          return { rows: result.rows.slice(0, 50), meta: result.meta };
        } catch (e) {
          return { error: `${errMsg(e)} — fix the metric/dimension/filter ids using the catalog and try again.` };
        }
      },
    }),
    explain_change: tool({
      description:
        "Explain why a metric changed between two periods: deterministic contribution analysis by dimension. Use for 'why is X up/down' questions.",
      parameters: z.object({
        metricId: z.string().max(64),
        periodA: periodSchema.describe("the later / current period"),
        periodB: periodSchema.describe("the earlier / comparison period"),
      }),
      execute: async ({ metricId, periodA, periodB }) => {
        try {
          const res = await explainChange({ metricId, periodA, periodB }, { persona });
          capture.querySpecs.push({ metrics: [metricId], period: periodA }, { metrics: [metricId], period: periodB });
          capture.toolNames.push("explain_change");
          return res;
        } catch (e) {
          return { error: `${errMsg(e)} — check the metricId against the catalog and try again.` };
        }
      },
    }),
    get_records: tool({
      description:
        "Fetch underlying source documents (SAP-style) for a records view id like 'production.production_orders', 'finance.gl_lines', 'quality.inspections', 'scm.po_items', 'hr.safety_events', 'tickets.tickets', 'sales.billing'. " +
        "Only filter by dimensions valid for that records view; if unsure, omit filters or use query_metrics instead.",
      parameters: z.object({
        recordsId: z.string().max(64),
        filters: z.array(filterSchema).max(5).nullable().optional(),
        period: periodSchema.nullable().optional(),
        limit: z.number().int().positive().max(20).nullable().optional(),
      }),
      execute: async (args) => {
        try {
          const rows = await runRecordsQuery(
            args.recordsId,
            { filters: args.filters ?? undefined, period: args.period ?? undefined, limit: args.limit ?? 10 },
            { persona },
          );
          capture.toolNames.push("get_records");
          return { rows };
        } catch (e) {
          return { error: `${errMsg(e)} — drop the bad filter, or use query_metrics for an aggregated answer instead.` };
        }
      },
    }),
  };
}

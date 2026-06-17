/**
 * Explain Change — deterministic contribution analysis (blueprint §9).
 * Math is SQL via the semantic layer; the LLM only narrates ranked facts.
 */
import { runSemanticQuery, type RunCtx } from "@/lib/run-query";
import { getDimension, getMetric, moduleList } from "@/semantics/catalog";
import { dimValidForMetrics } from "@/semantics/helpers";
import type { FilterSpec } from "@/semantics/types";

export interface ContributorRow {
  label: string;
  id: string;
  a: number | null;
  b: number | null;
  delta: number;
  /** share of the total |delta| explained by this member, % */
  sharePct: number;
}

const ADDITIVE_FORMATS = ["currency_inr", "tonnes", "count", "hours", "minutes", "number"];

export interface ExplainResult {
  /** false for ratio metrics — sharePct is omitted, ranking is by |delta| */
  additive: boolean;
  metricId: string;
  metricLabel: string;
  format: string;
  goodDirection: "up" | "down";
  periodA: { start: string; end: string };
  periodB: { start: string; end: string };
  totalA: number | null;
  totalB: number | null;
  delta: number;
  deltaPct: number | null;
  byDimension: { dimId: string; dimLabel: string; concentration: number; members: ContributorRow[] }[];
}

function candidateDims(metricId: string): string[] {
  const found = getMetric(metricId);
  if (!found) return [];
  const fromModule = moduleList
    .filter((m) => m.id === found.module.id)
    .flatMap((m) => m.hierarchies.flatMap((h) => h.levels));
  const unique = [...new Set(fromModule)];
  return unique.filter((d) => dimValidForMetrics(d, [metricId])).slice(0, 3);
}

export async function explainChange(opts: {
  metricId: string;
  periodA: { start: string; end: string };
  periodB: { start: string; end: string };
  filters?: FilterSpec[];
  dims?: string[];
}, ctx?: RunCtx): Promise<ExplainResult> {
  const { metricId, periodA, periodB } = opts;
  const found = getMetric(metricId);
  if (!found) throw new Error(`Unknown metric ${metricId}`);
  const dims = (opts.dims?.length ? opts.dims : candidateDims(metricId)).filter((d) =>
    dimValidForMetrics(d, [metricId]),
  );
  const additive = ADDITIVE_FORMATS.includes(found.metric.format);

  const totals = await Promise.all([
    runSemanticQuery({ metrics: [metricId], period: periodA, filters: opts.filters }, ctx),
    runSemanticQuery({ metrics: [metricId], period: periodB, filters: opts.filters }, ctx),
  ]);
  const totalA = (totals[0].rows[0]?.[metricId] as number | null) ?? null;
  const totalB = (totals[1].rows[0]?.[metricId] as number | null) ?? null;
  const delta = (totalA ?? 0) - (totalB ?? 0);
  const deltaPct = totalB ? (delta / Math.abs(totalB)) * 100 : null;

  const byDimension: ExplainResult["byDimension"] = [];
  for (const dimId of dims) {
    const [qa, qb] = await Promise.all([
      runSemanticQuery({ metrics: [metricId], dimensions: [dimId], period: periodA, filters: opts.filters, limit: 50 }, ctx),
      runSemanticQuery({ metrics: [metricId], dimensions: [dimId], period: periodB, filters: opts.filters, limit: 50 }, ctx),
    ]);
    const bMap = new Map(qb.rows.map((r) => [String(r[`${dimId}__id`] ?? r[dimId]), r[metricId] as number | null]));
    const seen = new Set<string>();
    const members: ContributorRow[] = [];
    for (const r of qa.rows) {
      const id = String(r[`${dimId}__id`] ?? r[dimId]);
      seen.add(id);
      const a = (r[metricId] as number | null) ?? null;
      const b = bMap.get(id) ?? null;
      members.push({
        id,
        label: String(r[dimId] ?? id),
        a,
        b,
        delta: (a ?? 0) - (b ?? 0),
        sharePct: 0,
      });
    }
    for (const [id, b] of bMap) {
      if (!seen.has(id)) members.push({ id, label: id, a: null, b, delta: -(b ?? 0), sharePct: 0 });
    }
    const denom = additive
      ? Math.abs(delta) > 1e-9
        ? Math.abs(delta)
        : members.reduce((s, m) => s + Math.abs(m.delta), 0) || 1
      : members.reduce((s, m) => s + Math.abs(m.delta), 0) || 1; // ratio: share of total movement, not of net change
    for (const m of members) m.sharePct = Math.round((Math.abs(m.delta) / denom) * 1000) / 10;
    members.sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
    const top = members.slice(0, 5);
    // ranking across dimensions: additive → share of net change; ratio → biggest own movement
    const concentration = top[0] ? (additive ? Math.abs(top[0].sharePct) : Math.abs(top[0].delta)) : 0;
    byDimension.push({
      dimId,
      dimLabel: getDimension(dimId)?.dimension.label ?? dimId,
      concentration,
      members: top,
    });
  }
  byDimension.sort((x, y) => y.concentration - x.concentration);

  return {
    additive,
    metricId,
    metricLabel: found.metric.label,
    format: found.metric.format,
    goodDirection: found.metric.goodDirection,
    periodA,
    periodB,
    totalA,
    totalB,
    delta,
    deltaPct,
    byDimension,
  };
}

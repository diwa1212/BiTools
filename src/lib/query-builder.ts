/**
 * Semantic query builder — the single choke point between the app/AI and SQL.
 * Identifiers come from the trusted catalog; user-supplied VALUES are always
 * parameterized. Nothing user-controlled is ever concatenated into SQL.
 */
import { getDimension, getMetric, getRecords } from "@/semantics/catalog";
import type {
  DimensionDef,
  FilterSpec,
  Grain,
  MetricDef,
  ModuleDef,
  QueryResult,
  QuerySpec,
} from "@/semantics/types";
import { shiftYears } from "@/lib/fiscal";

export class SemanticError extends Error {
  constructor(
    public code:
      | "INVALID_METRIC"
      | "INVALID_DIMENSION"
      | "DIMENSION_NOT_ON_FACT"
      | "INVALID_FILTER"
      | "INVALID_SORT"
      | "INVALID_RECORDS"
      | "UNSAFE_IDENTIFIER",
    message: string,
  ) {
    super(message);
  }
}

const IDENT = /^[a-z_][a-z0-9_]*$/;

function safeIdent(name: string): string {
  if (!IDENT.test(name)) throw new SemanticError("UNSAFE_IDENTIFIER", `Bad identifier: ${name}`);
  return name;
}

interface FactGroup {
  fact: string;
  dateColumn: string;
  module: ModuleDef;
  metrics: MetricDef[];
}

interface BuiltQuery {
  sql: string;
  params: unknown[];
  group: FactGroup;
}

function groupMetrics(spec: QuerySpec): FactGroup[] {
  const groups = new Map<string, FactGroup>();
  for (const id of spec.metrics) {
    const found = getMetric(id);
    if (!found) throw new SemanticError("INVALID_METRIC", `Unknown metric: ${id}`);
    const { metric, module } = found;
    const factDef = module.facts[metric.fact];
    if (!factDef) throw new SemanticError("INVALID_METRIC", `Metric ${id} has unknown fact`);
    const key = `${module.id}:${metric.fact}`;
    const g = groups.get(key) ?? {
      fact: metric.fact,
      dateColumn: factDef.dateColumn,
      module,
      metrics: [],
    };
    g.metrics.push(metric);
    groups.set(key, g);
  }
  return [...groups.values()];
}

function resolveDimension(id: string): DimensionDef {
  const found = getDimension(id);
  if (!found) throw new SemanticError("INVALID_DIMENSION", `Unknown dimension: ${id}`);
  return found.dimension;
}

function assertDimOnGroup(dim: DimensionDef, group: FactGroup): void {
  const factDef = group.module.facts[group.fact];
  if (!factDef || !factDef.dimensions.includes(dim.id)) {
    throw new SemanticError(
      "DIMENSION_NOT_ON_FACT",
      `Dimension ${dim.id} is not available for metric(s) on ${group.fact}. Pick dimensions shared by all requested metrics.`,
    );
  }
}

function periodSelect(grain: Grain, dateCol: string): { expr: string; joinDimDate: boolean } {
  const c = safeIdent(dateCol);
  switch (grain) {
    case "day":
      return { expr: `(f.${c})::text`, joinDimDate: false };
    case "month":
      return { expr: `to_char(f.${c}, 'YYYY-MM')`, joinDimDate: false };
    case "quarter":
      return { expr: `dd.fq`, joinDimDate: true };
    case "fy":
      return { expr: `dd.fy_label`, joinDimDate: true };
  }
}

function buildGroupQuery(
  group: FactGroup,
  spec: QuerySpec,
  period: { start: string; end: string } | undefined,
  withTargets: boolean,
): BuiltQuery {
  const params: unknown[] = [];
  const selects: string[] = [];
  const groupBys: string[] = [];
  const joins: string[] = [];
  const wheres: string[] = [];
  const fact = safeIdent(group.fact);
  const dateCol = safeIdent(group.dateColumn);

  if (spec.grain) {
    const p = periodSelect(spec.grain, group.dateColumn);
    selects.push(`${p.expr} as "period"`);
    groupBys.push(p.expr);
    if (p.joinDimDate) joins.push(`join dim_date dd on dd.date = f.${dateCol}`);
  }

  let dimIdx = 0;
  for (const dimId of spec.dimensions ?? []) {
    const dim = resolveDimension(dimId);
    assertDimOnGroup(dim, group);
    const col = safeIdent(dim.factColumn);
    if (dim.dim) {
      const alias = `d${dimIdx++}`;
      const t = safeIdent(dim.dim.table);
      const k = safeIdent(dim.dim.key);
      const l = safeIdent(dim.dim.labelColumn);
      joins.push(`left join ${t} ${alias} on ${alias}.${k} = f.${col}`);
      selects.push(`${alias}.${l} as "${dim.id}"`, `(f.${col})::text as "${dim.id}__id"`);
      groupBys.push(`${alias}.${l}`, `f.${col}`);
    } else {
      selects.push(`(f.${col})::text as "${dim.id}"`, `(f.${col})::text as "${dim.id}__id"`);
      groupBys.push(`f.${col}`);
    }
  }

  for (const m of group.metrics) {
    selects.push(`${m.sql} as "${m.id}"`);
    if (withTargets && (spec.compare === "target" || spec.compare === "both") && m.target) {
      selects.push(`${m.target.sql} as "${m.id}__target"`);
    }
  }

  if (period) {
    params.push(period.start, period.end);
    wheres.push(`f.${dateCol} between $${params.length - 1} and $${params.length}`);
  }

  for (const filter of spec.filters ?? []) {
    const dim = resolveDimension(filter.dimension);
    assertDimOnGroup(dim, group);
    const col = safeIdent(dim.factColumn);
    if (filter.op === "in") {
      params.push(filter.values.map(String));
      wheres.push(`(f.${col})::text = any($${params.length})`);
    } else if (filter.op === "eq") {
      params.push(String(filter.values[0]));
      wheres.push(`(f.${col})::text = $${params.length}`);
    } else {
      params.push(filter.values[0]);
      wheres.push(`f.${col} ${filter.op === "gte" ? ">=" : "<="} $${params.length}`);
    }
  }

  const sql = [
    `select ${selects.join(", ")}`,
    `from ${fact} f`,
    ...joins,
    wheres.length ? `where ${wheres.join(" and ")}` : "",
    groupBys.length ? `group by ${groupBys.join(", ")}` : "",
    `limit 10000`,
  ]
    .filter(Boolean)
    .join("\n");

  return { sql, params, group };
}

function shiftPeriodKey(grain: Grain, key: string, years: number): string {
  switch (grain) {
    case "day":
      return shiftYears(key, years);
    case "month": {
      const [y, m] = key.split("-").map(Number);
      return `${(y ?? 0) + years}-${String(m).padStart(2, "0")}`;
    }
    case "quarter": {
      const match = key.match(/^FY(\d{2}) Q(\d)$/);
      if (!match) return key;
      return `FY${Number(match[1]) + years} Q${match[2]}`;
    }
    case "fy": {
      const match = key.match(/^FY(\d{2})$/);
      if (!match) return key;
      return `FY${Number(match[1]) + years}`;
    }
  }
}

function rowKey(row: Record<string, unknown>, dimIds: string[], periodKey?: string): string {
  const parts = [periodKey ?? String(row["period"] ?? "")];
  for (const d of dimIds) parts.push(String(row[`${d}__id`] ?? row[d] ?? ""));
  return parts.join("‖");
}

export interface RunnableQuery {
  base: BuiltQuery[];
  ly: BuiltQuery[] | null;
  spec: QuerySpec;
}

export function buildQueries(spec: QuerySpec): RunnableQuery {
  if (!spec.metrics?.length) throw new SemanticError("INVALID_METRIC", "At least one metric required");
  const groups = groupMetrics(spec);
  const base = groups.map((g) => buildGroupQuery(g, spec, spec.period, true));
  let ly: BuiltQuery[] | null = null;
  if ((spec.compare === "ly" || spec.compare === "both") && spec.period) {
    const lyPeriod = {
      start: shiftYears(spec.period.start, -1),
      end: shiftYears(spec.period.end, -1),
    };
    ly = groups.map((g) => buildGroupQuery(g, spec, lyPeriod, false));
  }
  if (spec.sort) {
    const valid =
      spec.sort.by === "period" ||
      spec.metrics.includes(spec.sort.by) ||
      (spec.dimensions ?? []).includes(spec.sort.by);
    if (!valid) throw new SemanticError("INVALID_SORT", `Sort field not in query: ${spec.sort.by}`);
  }
  return { base, ly, spec };
}

/** Merge per-fact result sets (and LY rows) into the final row list. */
export function mergeResults(
  runnable: RunnableQuery,
  baseRows: Record<string, unknown>[][],
  lyRows: Record<string, unknown>[][] | null,
): QueryResult {
  const { spec } = runnable;
  const dimIds = spec.dimensions ?? [];
  const merged = new Map<string, Record<string, string | number | null>>();

  baseRows.forEach((rows) => {
    for (const row of rows) {
      const key = rowKey(row, dimIds);
      const target = merged.get(key) ?? buildSkeleton(row, dimIds);
      for (const [k, v] of Object.entries(row)) {
        if (k === "period" || dimIds.includes(k) || k.endsWith("__id")) continue;
        target[k] = v === null ? null : Number(v);
      }
      merged.set(key, target);
    }
  });

  if (lyRows && spec.grain) {
    const grain = spec.grain;
    lyRows.forEach((rows, gi) => {
      const group = runnable.base[gi]?.group;
      if (!group) return;
      for (const row of rows) {
        const shifted = shiftPeriodKey(grain, String(row["period"] ?? ""), 1);
        const key = rowKey(row, dimIds, shifted);
        const target = merged.get(key);
        if (!target) continue;
        for (const m of group.metrics) {
          const v = row[m.id];
          target[`${m.id}__ly`] = v === null || v === undefined ? null : Number(v);
        }
      }
    });
  } else if (lyRows && !spec.grain) {
    lyRows.forEach((rows, gi) => {
      const group = runnable.base[gi]?.group;
      const row = rows[0];
      if (!group || !row) return;
      for (const target of merged.values()) {
        for (const m of group.metrics) {
          const v = row[m.id];
          target[`${m.id}__ly`] = v === null || v === undefined ? null : Number(v);
        }
      }
    });
  }

  let rows = [...merged.values()];

  const sort = spec.sort;
  if (sort) {
    const dir = sort.dir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      const av = a[sort.by];
      const bv = b[sort.by];
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      return (av > bv ? 1 : -1) * dir;
    });
  } else if (spec.grain) {
    rows.sort((a, b) => String(a["period"] ?? "").localeCompare(String(b["period"] ?? "")));
  }

  const limit = Math.min(spec.limit ?? 1000, 5000);
  rows = rows.slice(0, limit);

  const metricsMeta = spec.metrics.map((id) => {
    const { metric } = getMetric(id)!;
    return {
      id,
      label: metric.label,
      format: metric.format,
      goodDirection: metric.goodDirection,
      hasTarget: Boolean(metric.target),
    };
  });
  const dimsMeta = dimIds.map((id) => ({ id, label: resolveDimension(id).label }));

  return { rows, meta: { metrics: metricsMeta, dimensions: dimsMeta }, querySpec: spec };
}

function buildSkeleton(
  row: Record<string, unknown>,
  dimIds: string[],
): Record<string, string | number | null> {
  const out: Record<string, string | number | null> = {};
  if ("period" in row) out["period"] = String(row["period"] ?? "");
  for (const d of dimIds) {
    out[d] = row[d] === null || row[d] === undefined ? null : String(row[d]);
    out[`${d}__id`] = row[`${d}__id`] === undefined ? null : String(row[`${d}__id`]);
  }
  return out;
}

/** Records (underlying documents) query. */
export function buildRecordsQuery(
  recordsId: string,
  opts: {
    filters?: FilterSpec[];
    period?: { start: string; end: string };
    limit?: number;
    offset?: number;
  },
): { sql: string; params: unknown[] } {
  const found = getRecords(recordsId);
  if (!found) throw new SemanticError("INVALID_RECORDS", `Unknown records view: ${recordsId}`);
  const { records } = found;
  const params: unknown[] = [];
  const wheres: string[] = [];
  const table = safeIdent(records.table);
  const dateCol = safeIdent(records.dateColumn);

  if (opts.period) {
    params.push(opts.period.start, opts.period.end);
    wheres.push(`${dateCol} between $${params.length - 1} and $${params.length}`);
  }
  for (const filter of opts.filters ?? []) {
    if (!records.dimensions.includes(filter.dimension)) {
      throw new SemanticError("INVALID_FILTER", `Filter ${filter.dimension} not valid for ${recordsId}`);
    }
    const dim = resolveDimension(filter.dimension);
    const col = safeIdent(dim.factColumn);
    if (filter.op === "in") {
      params.push(filter.values.map(String));
      wheres.push(`(${col})::text = any($${params.length})`);
    } else {
      params.push(String(filter.values[0]));
      wheres.push(`(${col})::text = $${params.length}`);
    }
  }

  const cols = records.columns
    .map((c) => {
      const id = safeIdent(c.column);
      return c.format === "date" ? `(${id})::text as ${id}` : id;
    })
    .join(", ");
  const sortCol = safeIdent(records.defaultSort.column);
  const dir = records.defaultSort.dir === "asc" ? "asc" : "desc";
  const limit = Math.min(opts.limit ?? 100, 500);
  const offset = Math.max(opts.offset ?? 0, 0);
  const sql = [
    `select ${cols} from ${table}`,
    wheres.length ? `where ${wheres.join(" and ")}` : "",
    `order by ${sortCol} ${dir}`,
    `limit ${limit} offset ${offset}`,
  ]
    .filter(Boolean)
    .join("\n");
  return { sql, params };
}

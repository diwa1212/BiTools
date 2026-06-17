import type { FormatKind, GoodDirection } from "@/lib/format";

export type ModuleId = "finance" | "scm" | "production" | "quality" | "hr" | "tickets" | "sales";

export type Grain = "day" | "month" | "quarter" | "fy";

/**
 * Dimension definition. Convention: every fact that supports a dimension uses the
 * SAME column name (`factColumn`). If `dim` is present the fact column is a key
 * into that table; otherwise the column value itself is the label (e.g. shift "A").
 */
export interface DimensionDef {
  id: string; // "org.unit", "production.shift"
  label: string;
  factColumn: string;
  dim?: { table: string; key: string; labelColumn: string };
  /** id of the parent dimension in a hierarchy (drill-down goes parent → child) */
  parent?: string;
  synonyms?: string[];
}

export interface MetricDef {
  id: string; // "production.coke_rate"
  label: string;
  /** GM-readable; shown in info tooltips and given to the AI catalog. */
  description: string;
  fact: string;
  /** Aggregate SQL over fact alias `f`. Trusted config — never user input. */
  sql: string;
  format: FormatKind;
  goodDirection: GoodDirection;
  /** Aggregate SQL for the target/budget comparison over the same fact. */
  target?: { sql: string; label?: string };
  synonyms: string[];
}

export interface RecordsDef {
  id: string;
  label: string;
  table: string;
  dateColumn: string;
  /** format "text"/"date" render as-is; others go through formatValue */
  columns: { column: string; label: string; format?: FormatKind | "text" | "date" }[];
  defaultSort: { column: string; dir: "asc" | "desc" };
  /** dimension ids usable as filters on this records table */
  dimensions: string[];
}

export interface FactDef {
  dateColumn: string;
  /** dimension ids available on this fact */
  dimensions: string[];
}

export interface HierarchyDef {
  id: string;
  label: string;
  /** ordered dimension ids, coarse → fine */
  levels: string[];
}

export interface ModuleDef {
  id: ModuleId;
  label: string;
  description: string;
  facts: Record<string, FactDef>;
  dimensions: DimensionDef[];
  metrics: MetricDef[];
  hierarchies: HierarchyDef[];
  /** metric ids for the overview KPI strip (order matters) */
  overviewKpis: string[];
  records: RecordsDef[];
}

export interface FilterSpec {
  dimension: string;
  op: "eq" | "in" | "gte" | "lte";
  values: (string | number)[];
}

export interface QuerySpec {
  metrics: string[];
  dimensions?: string[];
  filters?: FilterSpec[];
  period?: { start: string; end: string };
  grain?: Grain | null;
  compare?: "ly" | "target" | "both" | null;
  sort?: { by: string; dir: "asc" | "desc" } | null;
  limit?: number;
}

export interface QueryMetricMeta {
  id: string;
  label: string;
  format: FormatKind;
  goodDirection: GoodDirection;
  hasTarget: boolean;
}

export interface QueryResult {
  /** keys: "period", each dimension id, each metric id (+ `${id}__ly` / `${id}__target`) */
  rows: Record<string, string | number | null>[];
  meta: { metrics: QueryMetricMeta[]; dimensions: { id: string; label: string }[] };
  /** echo of the validated spec — powers "How I computed this" + audit log */
  querySpec: QuerySpec;
}

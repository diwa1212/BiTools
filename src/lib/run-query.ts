import { getDb } from "@/lib/db";
import {
  buildQueries,
  buildRecordsQuery,
  mergeResults,
  SemanticError,
} from "@/lib/query-builder";
import type { FilterSpec, QueryResult, QuerySpec } from "@/semantics/types";

export interface RunCtx {
  persona?: string;
}

export { SemanticError };

/**
 * Server-side result cache (perf pass): the demo dataset is static, so identical
 * specs return identical results. Keyed by spec+persona (RLS-safe), 120s TTL,
 * capped — lives per warm lambda, cleared on cold start.
 */
const CACHE_TTL_MS = 120_000;
const CACHE_MAX = 300;
const cache = new Map<string, { at: number; value: QueryResult }>();

function cacheGet(key: string): QueryResult | undefined {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}

function cacheSet(key: string, value: QueryResult): void {
  if (cache.size >= CACHE_MAX) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), value });
}

/** Execute a semantic query — used by /api/query, server components and AI tools. */
export async function runSemanticQuery(spec: QuerySpec, ctx?: RunCtx): Promise<QueryResult> {
  const key = `${ctx?.persona ?? ""}|${JSON.stringify(spec)}`;
  const cached = cacheGet(key);
  if (cached) return cached;

  const runnable = buildQueries(spec);
  const db = await getDb();
  const baseRows = await Promise.all(runnable.base.map((q) => db.query(q.sql, q.params, ctx)));
  const lyRows = runnable.ly
    ? await Promise.all(runnable.ly.map((q) => db.query(q.sql, q.params, ctx)))
    : null;
  const result = mergeResults(runnable, baseRows, lyRows);
  cacheSet(key, result);
  return result;
}

export async function runRecordsQuery(
  recordsId: string,
  opts: {
    filters?: FilterSpec[];
    period?: { start: string; end: string };
    limit?: number;
    offset?: number;
  },
  ctx?: RunCtx,
): Promise<Record<string, unknown>[]> {
  const { sql, params } = buildRecordsQuery(recordsId, opts);
  const db = await getDb();
  return db.query(sql, params, ctx);
}

let anchorCache: { at: number; value: string } | null = null;

/** Latest seeded business date — anchors all period presets (cached 10 min). */
export async function getAnchorDate(): Promise<string> {
  if (anchorCache && Date.now() - anchorCache.at < 600_000) return anchorCache.value;
  const db = await getDb();
  const rows = await db.query<{ d: string }>(
    "select max(date)::text as d from fact_production_daily",
  );
  const value = rows[0]?.d ?? new Date().toISOString().slice(0, 10);
  anchorCache = { at: Date.now(), value };
  return value;
}

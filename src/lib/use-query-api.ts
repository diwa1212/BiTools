"use client";

import { useQuery } from "@tanstack/react-query";
import type { QueryResult, QuerySpec } from "@/semantics/types";

export interface ChartData {
  result?: QueryResult;
  loading: boolean;
  error?: string;
  retry: () => void;
}

type Outcome = QueryResult | { error: { code: string; message: string } };

/** Safe fallback for array destructuring with noUncheckedIndexedAccess. */
export const EMPTY_CHART_DATA: ChartData = {
  result: undefined,
  loading: false,
  error: undefined,
  retry: () => {},
};

async function postBatch(specs: QuerySpec[]): Promise<Outcome[]> {
  const res = await fetch("/api/query", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ batch: specs }),
  });
  if (!res.ok) {
    const payload = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(payload?.error?.message ?? `Query failed (${res.status})`);
  }
  const payload = (await res.json()) as { results: Outcome[] };
  return payload.results;
}

/**
 * Page-level batched semantic queries: one HTTP call for the whole page (perf budget).
 * Pass null for specs that aren't ready; their slots return loading=false, result=undefined.
 */
export function useSemanticQueries(specs: (QuerySpec | null)[], enabled = true): ChartData[] {
  const active = specs.filter((s): s is QuerySpec => s !== null);
  const key = JSON.stringify(active);
  const q = useQuery({
    queryKey: ["semantic", key],
    queryFn: () => postBatch(active),
    enabled: enabled && active.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  let cursor = 0;
  return specs.map((spec) => {
    if (spec === null) {
      return { result: undefined, loading: false, error: undefined, retry: q.refetch };
    }
    const idx = cursor++;
    const outcome = q.data?.[idx];
    const errMsg =
      q.error instanceof Error
        ? q.error.message
        : outcome && "error" in outcome
          ? outcome.error.message
          : undefined;
    return {
      result: outcome && !("error" in outcome) ? outcome : undefined,
      loading: q.isPending,
      error: errMsg,
      retry: q.refetch,
    };
  });
}

export function useSemanticQuery(spec: QuerySpec | null, enabled = true): ChartData {
  const out = useSemanticQueries([spec], enabled);
  return out[0] ?? EMPTY_CHART_DATA;
}

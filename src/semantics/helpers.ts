/** Client-safe catalog helpers (pure data — no server imports). */
import { getDimension, getMetric } from "./catalog";
import type { FilterSpec } from "./types";

/** Is this dimension available on every fact behind these metrics? */
export function dimValidForMetrics(dimId: string, metricIds: string[]): boolean {
  const dim = getDimension(dimId);
  if (!dim) return false;
  return metricIds.every((mid) => {
    const m = getMetric(mid);
    if (!m) return false;
    const fact = m.module.facts[m.metric.fact];
    return Boolean(fact?.dimensions.includes(dimId));
  });
}

/** Subset of active filters that the given metrics can actually accept. */
export function filtersForMetrics(metricIds: string[], filters: FilterSpec[]): FilterSpec[] {
  return filters.filter((f) => dimValidForMetrics(f.dimension, metricIds));
}

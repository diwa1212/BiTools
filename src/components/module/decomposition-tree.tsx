"use client";

/**
 * Decomposition tree (Power BI's killer feature, rebuilt): split any metric by any
 * valid dimension, level by level. Drill path lives in the URL (?dt=) — shareable.
 */
import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, CornerDownRight, Plus, X } from "lucide-react";
import { formatDelta, formatPercent, formatValue } from "@/lib/format";
import { EMPTY_CHART_DATA, useSemanticQueries } from "@/lib/use-query-api";
import { getDimension, getMetric, modules } from "@/semantics/catalog";
import { dimValidForMetrics, filtersForMetrics } from "@/semantics/helpers";
import type { FilterSpec, ModuleId, QuerySpec } from "@/semantics/types";

interface Step {
  dim: string;
  valueId?: string;
  valueLabel?: string;
}

function parsePath(raw: string | null, fallbackMetric: string): { metric: string; steps: Step[] } {
  if (!raw) return { metric: fallbackMetric, steps: [] };
  const parts = raw.split("~");
  const metric = decodeURIComponent(parts[0] ?? "") || fallbackMetric;
  const steps: Step[] = [];
  for (const part of parts.slice(1)) {
    const [dim, valueId, valueLabel] = part.split(":").map((x) => decodeURIComponent(x ?? ""));
    if (dim) steps.push({ dim, valueId: valueId || undefined, valueLabel: valueLabel || undefined });
  }
  return { metric, steps };
}

function serializePath(metric: string, steps: Step[]): string {
  const parts = [encodeURIComponent(metric)];
  for (const s of steps) {
    parts.push(
      [s.dim, s.valueId ?? "", s.valueLabel ?? ""].map((x) => encodeURIComponent(x)).join(":").replace(/:+$/, ""),
    );
  }
  return parts.join("~");
}

export function DecompositionTree({
  moduleId,
  defaultMetric,
  dims,
  period,
  pageFilters,
}: {
  moduleId: ModuleId;
  defaultMetric: string;
  dims: string[];
  period: { start: string; end: string };
  pageFilters: FilterSpec[];
}) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { metric, steps: rawSteps } = parsePath(sp.get("dt"), defaultMetric);
  const mod = modules[moduleId];
  const metricMeta = getMetric(metric);

  // Don't land users on an empty Explorer: seed a sensible first breakdown
  // (the first dimension valid for this metric) until they choose their own.
  const firstValidDim = dims.find((d) => dimValidForMetrics(d, [metric]));
  const steps = rawSteps.length ? rawSteps : firstValidDim ? [{ dim: firstValidDim }] : [];

  const update = useCallback(
    (nextMetric: string, nextSteps: Step[]) => {
      const next = new URLSearchParams(sp.toString());
      next.set("dt", serializePath(nextMetric, nextSteps));
      next.set("tab", "explorer");
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [sp, router, pathname],
  );

  const ancestorFilters = (level: number): FilterSpec[] =>
    steps
      .slice(0, level)
      .filter((s) => s.valueId)
      .map((s) => ({ dimension: s.dim, op: "eq" as const, values: [s.valueId!] }));

  const specs: (QuerySpec | null)[] = steps.map((s, i) => ({
    metrics: [metric],
    dimensions: [s.dim],
    filters: [...filtersForMetrics([metric], pageFilters), ...ancestorFilters(i)],
    period,
    compare: "target",
    sort: { by: metric, dir: "desc" },
    limit: 8,
  }));

  const levelQueries = useSemanticQueries(specs);

  const usedDims = new Set(steps.map((s) => s.dim));
  const availableDims = useMemo(
    () => dims.filter((d) => !usedDims.has(d) && dimValidForMetrics(d, [metric])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dims, metric, steps.length],
  );

  const metricChoices = mod.metrics.filter((m) => dims.some((d) => dimValidForMetrics(d, [m.id])));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-card border border-border bg-surface p-3 shadow-[var(--shadow-card)]">
        <label htmlFor="dt-metric" className="text-ui text-text-3">
          Decompose
        </label>
        <select
          id="dt-metric"
          value={metric}
          onChange={(e) => update(e.target.value, [])}
          className="rounded-[8px] border border-border bg-surface px-2.5 py-1.5 text-ui text-text outline-none transition-colors duration-150 hover:border-border-strong"
        >
          {metricChoices.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
        {steps.filter((s) => s.valueId).length > 0 && (
          <nav className="flex flex-wrap items-center gap-1.5" aria-label="Drill path">
            {steps
              .filter((s) => s.valueId)
              .map((s, i) => (
                <button
                  key={`${s.dim}-${s.valueId}`}
                  type="button"
                  onClick={() => update(metric, steps.slice(0, i + 1))}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-label text-brand-strong transition-colors duration-150 hover:opacity-85"
                >
                  <CornerDownRight className="h-3 w-3" aria-hidden="true" />
                  {s.valueLabel ?? s.valueId}
                </button>
              ))}
            <button
              type="button"
              onClick={() => update(metric, [])}
              className="text-label text-text-3 underline-offset-2 hover:underline"
            >
              Reset
            </button>
          </nav>
        )}
      </div>

      {steps.map((step, level) => {
        const q = levelQueries[level] ?? EMPTY_CHART_DATA;
        const dimMeta = getDimension(step.dim);
        const within = steps
          .slice(0, level)
          .filter((s) => s.valueLabel)
          .map((s) => s.valueLabel)
          .join(" → ");
        const rows = q.result?.rows ?? [];
        const maxVal = Math.max(...rows.map((r) => Math.abs(Number(r[metric] ?? 0))), 1);
        const total = rows.reduce((s, r) => s + Number(r[metric] ?? 0), 0);

        return (
          <section key={`${step.dim}-${level}`} className="rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
            <header className="mb-2.5 flex items-center justify-between">
              <h3 className="text-body font-semibold text-text">
                By {dimMeta?.dimension.label ?? step.dim}
                {within && <span className="ml-2 font-normal text-text-3">within {within}</span>}
              </h3>
              <button
                type="button"
                aria-label="Remove this level"
                onClick={() => update(metric, steps.slice(0, level))}
                className="rounded p-1 text-text-3 transition-colors duration-150 hover:bg-surface-2 hover:text-text-2"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </header>

            {q.loading && <div className="skeleton h-40 rounded-[8px]" />}
            {q.error && <p className="py-6 text-center text-ui text-danger">{q.error}</p>}
            {!q.loading && !q.error && rows.length === 0 && (
              <p className="py-6 text-center text-ui text-text-3">No data at this level</p>
            )}

            <div className="space-y-1">
              {rows.map((row) => {
                const id = String(row[`${step.dim}__id`] ?? "");
                const label = String(row[step.dim] ?? "—");
                const value = Number(row[metric] ?? 0);
                const target = row[`${metric}__target`];
                const selected = step.valueId === id;
                const delta =
                  typeof target === "number" && metricMeta
                    ? formatDelta(value, target, metricMeta.metric.format, metricMeta.metric.goodDirection)
                    : null;
                return (
                  <div
                    key={id}
                    className={`group flex items-center gap-3 rounded-[8px] px-2 py-1.5 transition-colors duration-150 ${
                      selected ? "bg-brand-soft" : "hover:bg-surface-2"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        update(metric, [
                          ...steps.slice(0, level),
                          { dim: step.dim, valueId: id, valueLabel: label },
                        ])
                      }
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span className={`w-44 truncate text-ui ${selected ? "font-medium text-brand-strong" : "text-text-2"}`}>
                        {label}
                      </span>
                      <span className="relative h-3.5 flex-1 overflow-hidden rounded-full bg-surface-2">
                        <span
                          className="absolute inset-y-0 left-0 rounded-full bg-brand opacity-80"
                          style={{ width: `${(Math.abs(value) / maxVal) * 100}%` }}
                        />
                      </span>
                      <span className="num w-24 text-right text-ui font-medium text-text">
                        {formatValue(value, metricMeta?.metric.format ?? "number")}
                      </span>
                      <span className="num w-14 text-right text-label text-text-3">
                        {formatPercent(total ? (value / total) * 100 : null, 0)}
                      </span>
                      <span className={`num w-24 text-right text-label ${delta?.tone === "good" ? "text-success" : delta?.tone === "bad" ? "text-danger" : "text-text-3"}`}>
                        {delta ? `${delta.pct} vs plan` : ""}
                      </span>
                    </button>
                    <a
                      href={`/${moduleId}/d/${encodeURIComponent(step.dim)}/${encodeURIComponent(id)}`}
                      aria-label={`Open ${label} detail`}
                      className="rounded p-1 text-text-3 opacity-0 transition-opacity duration-150 hover:text-brand group-hover:opacity-100"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {availableDims.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-card border border-dashed border-border bg-surface p-3">
          <span className="text-ui text-text-3">
            {steps.length === 0 ? "Split by" : "Then split by"}
          </span>
          {availableDims.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => update(metric, [...steps, { dim: d }])}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-ui text-text-2 transition-colors duration-150 hover:border-[var(--brand-400)] hover:text-brand"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {getDimension(d)?.dimension.label ?? d}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

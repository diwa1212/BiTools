"use client";

/** Renders a trend / bar / pareto chart from a query spec + chart hint. Shared by Ask AI and pinned views. */
import { BarChart } from "./bar-chart";
import { TrendChart } from "./trend-chart";
import type { ChartData } from "@/lib/use-query-api";
import type { QuerySpec } from "@/semantics/types";

export type ChartHint = "trend" | "bar" | "pareto";

export function ChartFromSpec({
  q,
  spec,
  chart,
  height,
}: {
  q: ChartData;
  spec: QuerySpec;
  chart?: ChartHint;
  height: number;
}) {
  const metricIds = spec.metrics;
  const dim = spec.dimensions?.[0];
  const kind: ChartHint | undefined = chart ?? (spec.grain ? "trend" : dim ? "bar" : undefined);
  const rows = q.result?.rows.length ?? 0;
  if (kind === "trend") {
    return (
      <TrendChart
        q={q}
        metricIds={metricIds}
        area
        showTarget={spec.compare === "target" || spec.compare === "both"}
        showLy={spec.compare === "ly" || spec.compare === "both"}
        height={height}
        ariaLabel="chart"
      />
    );
  }
  if ((kind === "bar" || kind === "pareto") && dim) {
    return (
      <BarChart
        q={q}
        metricId={metricIds[0] ?? ""}
        dimensionId={dim}
        pareto={kind === "pareto"}
        horizontal={kind === "bar" && rows > 6}
        height={height}
        ariaLabel="chart"
      />
    );
  }
  return null;
}

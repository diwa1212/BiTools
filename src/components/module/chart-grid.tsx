"use client";

import { ChartCard } from "@/components/chart-kit/chart-card";
import { BarChart } from "@/components/chart-kit/bar-chart";
import { HeatmapChart } from "@/components/chart-kit/heatmap-chart";
import { ScatterChart } from "@/components/chart-kit/scatter-chart";
import { TrendChart } from "@/components/chart-kit/trend-chart";
import { WaterfallChart, type WaterfallItem } from "@/components/chart-kit/waterfall-chart";
import type { PointClick } from "@/components/chart-kit/echart";
import type { ChartData } from "@/lib/use-query-api";
import type { ChartBlock } from "@/semantics/ui";
import type { ModuleId } from "@/semantics/types";

/** Named builders for derived charts (kept here so blocks stay pure config). */
function buildWaterfall(block: ChartBlock, q: ChartData): WaterfallItem[] {
  if (block.builder !== "finance_pnl" || !q.result) return [];
  const metric = block.metrics[0] ?? "";
  const dim = block.dimensions?.[0] ?? "";
  const byCat = new Map<string, number>();
  for (const row of q.result.rows) {
    byCat.set(String(row[dim] ?? ""), Number(row[metric] ?? 0));
  }
  const items: WaterfallItem[] = [];
  const revenue = byCat.get("Revenue") ?? 0;
  items.push({ name: "Revenue", value: revenue, kind: "total" });
  const costOrder = ["Raw material", "Employee", "Energy", "Stores & spares", "Services", "Other"];
  let running = revenue;
  for (const cat of costOrder) {
    const v = byCat.get(cat);
    if (v === undefined) continue;
    items.push({ name: cat, value: -v, kind: "delta" });
    running -= v;
  }
  items.push({ name: "EBITDA", value: running, kind: "total" });
  const dep = byCat.get("Depreciation");
  if (dep !== undefined) {
    items.push({ name: "Depreciation", value: -dep, kind: "delta" });
    running -= dep;
    items.push({ name: "EBIT", value: running, kind: "total" });
  }
  return items;
}

export function ChartGrid({
  blocks,
  queries,
  moduleId,
  footnote,
  onDrill,
}: {
  blocks: ChartBlock[];
  queries: ChartData[];
  moduleId: ModuleId;
  footnote: string;
  onDrill: (dim: string, metricId: string, p: PointClick) => void;
}) {
  void moduleId;
  const clickHandler = (block: ChartBlock) => {
    if (!block.clickFilterDim) return undefined;
    const dim = block.clickFilterDim;
    const metricId = block.metrics[0] ?? "";
    return (p: PointClick) => onDrill(dim, metricId, p);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {blocks.map((block, i) => {
        const q = queries[i] ?? { loading: false, retry: () => {} };
        const common = { q, onPointClick: clickHandler(block), height: block.height };
        return (
          <div key={block.title} className={block.span === 2 ? "xl:col-span-2" : undefined}>
            <ChartCard title={block.title} info={block.info} footnote={footnote} result={q.result}>
              {block.kind === "trend" && (
                <TrendChart
                  {...common}
                  metricIds={block.metrics}
                  area={block.area}
                  showTarget={block.showTarget}
                  showLy={block.showLy}
                  ariaLabel={block.title}
                />
              )}
              {(block.kind === "bar" || block.kind === "pareto") && (
                <BarChart
                  {...common}
                  metricId={block.metrics[0] ?? ""}
                  dimensionId={block.dimensions?.[0] ?? ""}
                  pareto={block.kind === "pareto"}
                  horizontal={block.horizontal}
                  maxBars={block.maxBars}
                  ariaLabel={block.title}
                />
              )}
              {block.kind === "heatmap" && (
                <HeatmapChart
                  {...common}
                  metricId={block.metrics[0] ?? ""}
                  xDimensionId={block.xDim ?? ""}
                  yDimensionId={block.yDim ?? ""}
                  ariaLabel={block.title}
                />
              )}
              {block.kind === "scatter" && (
                <ScatterChart
                  {...common}
                  dimensionId={block.dimensions?.[0] ?? ""}
                  xMetricId={block.xMetric ?? ""}
                  yMetricId={block.yMetric ?? ""}
                  sizeMetricId={block.sizeMetric}
                  ariaLabel={block.title}
                />
              )}
              {block.kind === "waterfall" && (
                <WaterfallChart
                  items={buildWaterfall(block, q)}
                  format="currency_inr"
                  loading={q.loading}
                  error={q.error}
                  onRetry={q.retry}
                  height={block.height}
                  ariaLabel={block.title}
                />
              )}
            </ChartCard>
          </div>
        );
      })}
    </div>
  );
}

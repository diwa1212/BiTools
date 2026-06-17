"use client";

/** Grid heatmap (e.g. unit × shift plan attainment). Needs a query with exactly 2 dimensions. */
import { useMemo } from "react";
import { formatValue } from "@/lib/format";
import type { ChartData } from "@/lib/use-query-api";
import { EChart, type PointClick } from "./echart";
import { axisDefaults, readChartTokens } from "./theme";
import { itemTooltip, tooltipShell } from "./tooltip";

export function HeatmapChart({
  q,
  metricId,
  xDimensionId,
  yDimensionId,
  height = 320,
  onPointClick,
  ariaLabel,
}: {
  q: ChartData;
  metricId: string;
  xDimensionId: string;
  yDimensionId: string;
  height?: number;
  onPointClick?: (p: PointClick) => void;
  ariaLabel: string;
}) {
  const option = useMemo(() => {
    const result = q.result;
    if (!result || result.rows.length === 0) return null;
    const t = readChartTokens();
    const ax = axisDefaults(t);
    const meta = result.meta.metrics.find((m) => m.id === metricId);
    if (!meta) return null;

    const sortCat = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
    const xs = [...new Set(result.rows.map((r) => String(r[xDimensionId] ?? "—")))].sort(sortCat);
    const ys = [...new Set(result.rows.map((r) => String(r[yDimensionId] ?? "—")))].sort(sortCat);
    const values = result.rows.map((r) => Number(r[metricId] ?? 0)).filter((v) => !Number.isNaN(v));
    const min = Math.min(...values);
    const max = Math.max(...values);

    // Cells ramp light→dark (brandSoft→brand). A single fixed label colour goes
    // invisible on the dark end, so pick the label colour per cell by how far the
    // value sits up the ramp: white on dark cells, --text on light ones.
    const span = max - min || 1;
    const data = result.rows.map((row) => {
      const val = Number(row[metricId] ?? 0);
      const norm = (val - min) / span;
      return {
        value: [xs.indexOf(String(row[xDimensionId] ?? "—")), ys.indexOf(String(row[yDimensionId] ?? "—")), row[metricId]],
        row,
        label: { color: norm > 0.55 ? "#ffffff" : t.text },
      };
    });

    return {
      tooltip: {
        ...tooltipShell("item"),
        formatter: itemTooltip([meta], {
          drillHint: Boolean(onPointClick),
          title: (p) => {
            const row = p.data?.row as Record<string, unknown> | undefined;
            return `${row?.[yDimensionId] ?? ""} · ${row?.[xDimensionId] ?? ""}`;
          },
        }),
      },
      grid: { left: 8, right: 12, top: 8, bottom: 52, containLabel: true },
      xAxis: { type: "category", data: xs, ...ax, splitLine: { show: false }, position: "top", axisLabel: { ...ax.axisLabel, interval: 0, fontSize: 10.5, hideOverlap: false } },
      yAxis: { type: "category", data: ys, ...ax, splitLine: { show: false }, inverse: true, axisLabel: { ...ax.axisLabel, interval: 0 } },
      visualMap: {
        min,
        max,
        calculable: false,
        orient: "horizontal",
        left: "center",
        bottom: 8,
        itemWidth: 14,
        itemHeight: 160,
        textStyle: { color: t.text3, fontSize: 11 },
        padding: [4, 8],
        inRange: { color: [t.brandSoft, t.brand] },
        formatter: (v: number) => formatValue(v, meta.format),
      },
      series: [
        {
          type: "heatmap",
          data,
          label: {
            show: xs.length * ys.length <= 60,
            fontSize: 10.5,
            color: t.text,
            formatter: (p: { data?: { value?: [number, number, number | null] } }) =>
              formatValue(p.data?.value?.[2] ?? null, meta.format),
          },
          itemStyle: { borderColor: t.surface, borderWidth: 2, borderRadius: 4 },
          emphasis: { itemStyle: { shadowBlur: 0, borderColor: t.brand, borderWidth: 2 } },
        },
      ],
    };
  }, [q.result, metricId, xDimensionId, yDimensionId, onPointClick]);

  return (
    <EChart
      option={option}
      height={height}
      loading={q.loading}
      error={q.error}
      empty={!q.loading && !q.error && (q.result?.rows.length ?? 0) === 0}
      onRetry={q.retry}
      onPointClick={onPointClick}
      ariaLabel={ariaLabel}
    />
  );
}

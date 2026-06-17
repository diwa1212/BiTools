"use client";

/** Categorical bars (vertical or horizontal) with optional Pareto cumulative line. */
import { useMemo } from "react";
import { formatValue } from "@/lib/format";
import type { ChartData } from "@/lib/use-query-api";
import { EChart, type PointClick } from "./echart";
import { axisDefaults, readChartTokens } from "./theme";
import { itemTooltip, tooltipShell } from "./tooltip";

export function BarChart({
  q,
  metricId,
  dimensionId,
  horizontal = false,
  pareto = false,
  maxBars = 12,
  height = 280,
  onPointClick,
  ariaLabel,
}: {
  q: ChartData;
  metricId: string;
  dimensionId: string;
  horizontal?: boolean;
  pareto?: boolean;
  maxBars?: number;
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

    // Rank descending, then enrich each row with rank + share-of-total for the tooltip.
    const ranked = [...result.rows]
      .filter((r) => r[metricId] !== null)
      .sort((a, b) => Number(b[metricId] ?? 0) - Number(a[metricId] ?? 0))
      .slice(0, maxBars);
    const total = ranked.reduce((s, r) => s + Number(r[metricId] ?? 0), 0) || 1;
    const enriched: Record<string, string | number | null>[] = ranked.map((row, i) => ({
      ...row,
      __rank: i + 1,
      __rank_total: ranked.length,
      __share_pct: Math.round((Number(row[metricId] ?? 0) / total) * 1000) / 10,
    }));
    const display = horizontal ? [...enriched].reverse() : enriched; // largest on top for horizontal

    const categories = display.map((r) => String(r[dimensionId] ?? "—"));
    let running = 0;
    const cumulative = enriched.map((r) => {
      running += Number(r[metricId] ?? 0);
      return Math.round((running / total) * 1000) / 10;
    });

    const catAxis = { type: "category", data: categories, ...ax, splitLine: { show: false } };
    const valAxis = {
      type: "value",
      ...ax,
      axisLine: { show: false },
      axisLabel: { ...ax.axisLabel, formatter: (v: number) => formatValue(v, meta.format) },
    };

    const series: Record<string, unknown>[] = [
      {
        name: meta.label,
        type: "bar",
        barMaxWidth: 26,
        itemStyle: { color: t.brand, borderRadius: horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0] },
        emphasis: { itemStyle: { color: t.palette[1] } },
        data: display.map((row) => ({ value: row[metricId], row })),
      },
    ];
    if (pareto && !horizontal) {
      series.push({
        name: "Cumulative",
        type: "line",
        yAxisIndex: 1,
        symbol: "circle",
        symbolSize: 4,
        lineStyle: { width: 1.5, color: t.warn },
        itemStyle: { color: t.warn },
        tooltip: { show: false },
        data: cumulative,
      });
    }

    return {
      tooltip: {
        ...tooltipShell("item"),
        formatter: itemTooltip([meta], { drillHint: Boolean(onPointClick) }),
      },
      grid: { left: 8, right: pareto ? 36 : 12, top: 24, bottom: 4, containLabel: true },
      xAxis: horizontal ? valAxis : catAxis,
      yAxis: pareto
        ? [
            horizontal ? catAxis : valAxis,
            {
              type: "value",
              min: 0,
              max: 100,
              ...ax,
              axisLine: { show: false },
              splitLine: { show: false },
              axisLabel: { ...ax.axisLabel, formatter: "{value}%" },
            },
          ]
        : horizontal
          ? catAxis
          : valAxis,
      series,
    };
  }, [q.result, metricId, dimensionId, horizontal, pareto, maxBars, onPointClick]);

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

"use client";

/** Time-series line/area chart with optional plan (target) overlay and LY ghost line. */
import { useMemo } from "react";
import { formatPeriodLabel, formatValue } from "@/lib/format";
import type { ChartData } from "@/lib/use-query-api";
import { EChart, type PointClick } from "./echart";
import { axisDefaults, readChartTokens } from "./theme";
import { axisTooltip, tooltipShell } from "./tooltip";

export function TrendChart({
  q,
  metricIds,
  area = false,
  showTarget = false,
  showLy = false,
  height = 280,
  onPointClick,
  ariaLabel,
}: {
  q: ChartData;
  metricIds: string[];
  area?: boolean;
  showTarget?: boolean;
  showLy?: boolean;
  height?: number;
  onPointClick?: (p: PointClick) => void;
  ariaLabel: string;
}) {
  const option = useMemo(() => {
    const result = q.result;
    if (!result || result.rows.length === 0) return null;
    const t = readChartTokens();
    const ax = axisDefaults(t);
    const metas = metricIds
      .map((id) => result.meta.metrics.find((m) => m.id === id))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
    const categories = result.rows.map((r) => formatPeriodLabel(String(r["period"] ?? "")));

    const series: Record<string, unknown>[] = [];
    metas.forEach((m, i) => {
      series.push({
        name: m.label,
        type: "line",
        smooth: 0.25,
        symbol: "circle",
        symbolSize: 5,
        showSymbol: result.rows.length <= 40,
        lineStyle: { width: 2 },
        areaStyle: area && i === 0 ? { color: t.brandSoft, opacity: 0.9 } : undefined,
        emphasis: { focus: "series" },
        data: result.rows.map((row) => ({ value: row[m.id], row })),
      });
      if (showTarget) {
        series.push({
          name: `${m.label} — plan`,
          type: "line",
          symbol: "none",
          lineStyle: { width: 1.5, type: "dashed", color: t.text3 },
          itemStyle: { color: t.text3 },
          tooltip: { show: false },
          data: result.rows.map((row) => row[`${m.id}__target`] ?? null),
        });
      }
      if (showLy) {
        series.push({
          name: `${m.label} — last year`,
          type: "line",
          symbol: "none",
          lineStyle: { width: 1.5, color: t.ice },
          itemStyle: { color: t.ice },
          tooltip: { show: false },
          data: result.rows.map((row) => row[`${m.id}__ly`] ?? null),
        });
      }
    });

    const fmt = metas[0]?.format ?? "number";
    return {
      tooltip: { ...tooltipShell("axis"), formatter: axisTooltip(metas, { drillHint: Boolean(onPointClick) }) },
      legend:
        series.length > 1
          ? { top: 0, left: 0, icon: "roundRect", itemWidth: 10, itemHeight: 3, textStyle: { color: t.text2, fontSize: 11.5 } }
          : undefined,
      xAxis: { type: "category", data: categories, ...ax, splitLine: { show: false }, boundaryGap: false },
      yAxis: {
        type: "value",
        ...ax,
        axisLine: { show: false },
        scale: true,
        axisLabel: { ...ax.axisLabel, formatter: (v: number) => formatValue(v, fmt) },
      },
      series,
    };
  }, [q.result, metricIds, area, showTarget, showLy, onPointClick]);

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

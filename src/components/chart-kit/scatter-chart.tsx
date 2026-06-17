"use client";

/** Entity scatter (e.g. vendors: OTIF vs cycle time, bubble = spend). One dimension, 2–3 metrics. */
import { useMemo } from "react";
import { formatValue } from "@/lib/format";
import type { ChartData } from "@/lib/use-query-api";
import { EChart, type PointClick } from "./echart";
import { axisDefaults, readChartTokens } from "./theme";
import { itemTooltip, tooltipShell } from "./tooltip";

export function ScatterChart({
  q,
  dimensionId,
  xMetricId,
  yMetricId,
  sizeMetricId,
  height = 300,
  onPointClick,
  ariaLabel,
}: {
  q: ChartData;
  dimensionId: string;
  xMetricId: string;
  yMetricId: string;
  sizeMetricId?: string;
  height?: number;
  onPointClick?: (p: PointClick) => void;
  ariaLabel: string;
}) {
  const option = useMemo(() => {
    const result = q.result;
    if (!result || result.rows.length === 0) return null;
    const t = readChartTokens();
    const ax = axisDefaults(t);
    const mx = result.meta.metrics.find((m) => m.id === xMetricId);
    const my = result.meta.metrics.find((m) => m.id === yMetricId);
    const ms = sizeMetricId ? result.meta.metrics.find((m) => m.id === sizeMetricId) : undefined;
    if (!mx || !my) return null;

    const sizes = sizeMetricId ? result.rows.map((r) => Number(r[sizeMetricId] ?? 0)) : [];
    const maxSize = Math.max(...sizes, 1);

    return {
      tooltip: {
        ...tooltipShell("item"),
        formatter: itemTooltip([my], {
          drillHint: Boolean(onPointClick),
          title: (p) => String((p.data?.row as Record<string, unknown> | undefined)?.[dimensionId] ?? ""),
          extra: [
            { key: xMetricId, label: mx.label, format: mx.format },
            ...(ms ? [{ key: ms.id, label: ms.label, format: ms.format }] : []),
          ],
        }),
      },
      grid: { left: 8, right: 16, top: 16, bottom: 4, containLabel: true },
      xAxis: {
        type: "value",
        name: mx.label,
        nameTextStyle: { color: t.text3, fontSize: 11 },
        scale: true,
        ...ax,
        axisLabel: { ...ax.axisLabel, formatter: (v: number) => formatValue(v, mx.format) },
      },
      yAxis: {
        type: "value",
        name: my.label,
        nameTextStyle: { color: t.text3, fontSize: 11 },
        scale: true,
        ...ax,
        axisLine: { show: false },
        axisLabel: { ...ax.axisLabel, formatter: (v: number) => formatValue(v, my.format) },
      },
      series: [
        {
          type: "scatter",
          symbolSize: (val: unknown, p: { data?: { row?: Record<string, number | null> } }) => {
            if (!sizeMetricId) return 14;
            const s = Number(p.data?.row?.[sizeMetricId] ?? 0);
            return 10 + Math.sqrt(s / maxSize) * 28;
          },
          itemStyle: { color: t.brand, opacity: 0.78, borderColor: t.surface, borderWidth: 1 },
          emphasis: { itemStyle: { opacity: 1, borderColor: t.text } },
          data: result.rows.map((row) => ({ value: [row[xMetricId], row[yMetricId]], row })),
        },
      ],
    };
  }, [q.result, dimensionId, xMetricId, yMetricId, sizeMetricId, onPointClick]);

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

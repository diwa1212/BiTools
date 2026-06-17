"use client";

/** Waterfall bridge (e.g. revenue → EBITDA, cost MoM bridge) via stacked-bar technique. */
import { useMemo } from "react";
import { formatValue, type FormatKind } from "@/lib/format";
import { EChart, type PointClick } from "./echart";
import { axisDefaults, readChartTokens } from "./theme";
import { tooltipShell } from "./tooltip";

export interface WaterfallItem {
  name: string;
  value: number;
  kind: "delta" | "total";
}

export function WaterfallChart({
  items,
  format,
  /** when true, increases are bad (cost bridges) */
  invertColors = false,
  loading,
  error,
  onRetry,
  height = 280,
  onPointClick,
  ariaLabel,
}: {
  items: WaterfallItem[];
  format: FormatKind;
  invertColors?: boolean;
  loading?: boolean;
  error?: string;
  onRetry?: () => void;
  height?: number;
  onPointClick?: (p: PointClick) => void;
  ariaLabel: string;
}) {
  const option = useMemo(() => {
    if (!items.length) return null;
    const t = readChartTokens();
    const ax = axisDefaults(t);
    const up = invertColors ? t.danger : t.success;
    const down = invertColors ? t.success : t.danger;

    let running = 0;
    const base: number[] = [];
    const bars: { value: number; itemStyle: { color: string; borderRadius: number[] }; name: string }[] = [];
    for (const it of items) {
      if (it.kind === "total") {
        base.push(0);
        bars.push({ value: it.value, itemStyle: { color: t.brand, borderRadius: [4, 4, 0, 0] }, name: it.name });
        running = it.value;
      } else {
        const start = running;
        running += it.value;
        base.push(Math.min(start, running));
        bars.push({
          value: Math.abs(it.value),
          itemStyle: { color: it.value >= 0 ? up : down, borderRadius: [3, 3, 3, 3] },
          name: it.name,
        });
      }
    }

    return {
      tooltip: {
        ...tooltipShell("item"),
        formatter: (p: { name?: string; dataIndex: number }) => {
          const it = items[p.dataIndex];
          if (!it) return "";
          const sign = it.kind === "delta" && it.value > 0 ? "+" : it.kind === "delta" && it.value < 0 ? "−" : "";
          return (
            `<div style="background:var(--tooltip-bg);border:1px solid var(--tooltip-border);border-radius:10px;padding:10px 12px;box-shadow:var(--shadow-pop)">` +
            `<div style="font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--tooltip-text-2);margin-bottom:4px">${it.name}</div>` +
            `<div style="font-size:13px;font-weight:600;color:var(--tooltip-text);font-variant-numeric:tabular-nums">${sign}${formatValue(Math.abs(it.value), format)}</div></div>`
          );
        },
      },
      xAxis: {
        type: "category",
        data: items.map((i) => i.name),
        ...ax,
        splitLine: { show: false },
        axisLabel: { ...ax.axisLabel, interval: 0, rotate: items.length > 7 ? 28 : 0 },
      },
      yAxis: {
        type: "value",
        ...ax,
        axisLine: { show: false },
        axisLabel: { ...ax.axisLabel, formatter: (v: number) => formatValue(v, format) },
      },
      series: [
        { type: "bar", stack: "wf", itemStyle: { color: "transparent" }, emphasis: { itemStyle: { color: "transparent" } }, tooltip: { show: false }, data: base, barMaxWidth: 34 },
        { type: "bar", stack: "wf", data: bars, barMaxWidth: 34 },
      ],
    };
  }, [items, format, invertColors]);

  return (
    <EChart
      option={option}
      height={height}
      loading={loading}
      error={error}
      empty={!loading && !error && items.length === 0}
      onRetry={onRetry}
      onPointClick={onPointClick}
      ariaLabel={ariaLabel}
    />
  );
}

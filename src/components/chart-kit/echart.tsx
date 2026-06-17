"use client";

/**
 * Base ECharts wrapper (iron rule 7): every chart goes through this — never raw ECharts in pages.
 * Provides: token theme (re-applied on dark-mode toggle), resize, dispose, click events,
 * loading skeleton, empty state, error state, a11y label.
 */
import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, HeatmapChart, LineChart, ScatterChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  TooltipComponent,
  VisualMapComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import { baseOption, readChartTokens } from "./theme";
import { ChartEmpty, ChartError, ChartSkeleton } from "./states";

echarts.use([
  BarChart,
  LineChart,
  ScatterChart,
  HeatmapChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapComponent,
  MarkLineComponent,
  MarkAreaComponent,
  CanvasRenderer,
]);

export interface PointClick {
  seriesId?: string;
  name?: string;
  dataIndex: number;
  row?: Record<string, string | number | null>;
  /** viewport coords of the click — lets consumers anchor a drill popover */
  x?: number;
  y?: number;
}

export interface EChartProps {
  option: Record<string, unknown> | null;
  height?: number;
  loading?: boolean;
  error?: string;
  empty?: boolean;
  emptyMessage?: string;
  onRetry?: () => void;
  onPointClick?: (p: PointClick) => void;
  ariaLabel: string;
}

export function EChart({
  option,
  height = 280,
  loading,
  error,
  empty,
  emptyMessage,
  onRetry,
  onPointClick,
  ariaLabel,
}: EChartProps) {
  const elRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const optionRef = useRef(option);
  optionRef.current = option;
  const clickRef = useRef(onPointClick);
  clickRef.current = onPointClick;

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const chart = echarts.init(el, undefined, { renderer: "canvas" });
    chartRef.current = chart;

    chart.on("click", (params) => {
      const p = params as unknown as {
        seriesId?: string;
        name?: string;
        dataIndex: number;
        data?: { row?: Record<string, string | number | null> };
        event?: { event?: MouseEvent };
      };
      const native = p.event?.event;
      clickRef.current?.({
        seriesId: p.seriesId,
        name: p.name,
        dataIndex: p.dataIndex,
        row: p.data?.row,
        x: native?.clientX,
        y: native?.clientY,
      });
    });

    const apply = () => {
      if (!optionRef.current) return;
      const t = readChartTokens();
      chart.setOption({ ...baseOption(t), ...optionRef.current }, { notMerge: true });
    };
    apply();
    // ECharts can mount before the flex/grid cell has measured width — force a
    // resize on the next frame (and shortly after) so the canvas never renders blank.
    requestAnimationFrame(() => chart.resize());
    const t0 = setTimeout(() => chart.resize(), 80);

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);

    // theme toggle → re-resolve token colors
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      clearTimeout(t0);
      ro.disconnect();
      mo.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || !option) return;
    const t = readChartTokens();
    chart.setOption({ ...baseOption(t), ...option }, { notMerge: true });
    requestAnimationFrame(() => chart.resize());
  }, [option]);

  // The chart mount node is ALWAYS rendered so `elRef` exists on first paint —
  // otherwise echarts.init (mount effect) runs before the node mounts and the
  // canvas never initializes when the component starts in a loading state.
  // Loading / error / empty are overlaid on top instead of replacing the node.
  const showEmpty = (empty || !option) && !loading && !error;
  return (
    <div className="relative w-full" style={{ height }}>
      <div
        ref={elRef}
        role="img"
        aria-label={ariaLabel}
        style={{ height }}
        className="w-full cursor-pointer [&_canvas]:rounded-[8px]"
      />
      {loading && (
        <div className="absolute inset-0">
          <ChartSkeleton height={height} />
        </div>
      )}
      {error && (
        <div className="absolute inset-0">
          <ChartError height={height} message={error} onRetry={onRetry} />
        </div>
      )}
      {showEmpty && (
        <div className="absolute inset-0">
          <ChartEmpty height={height} message={emptyMessage} />
        </div>
      )}
    </div>
  );
}

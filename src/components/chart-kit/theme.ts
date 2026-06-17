/**
 * ECharts theme resolved from the design tokens at runtime (canvas can't read CSS vars).
 * Re-read on theme toggle via the MutationObserver in echart.tsx.
 */

export interface ChartTokens {
  palette: string[];
  text: string;
  text2: string;
  text3: string;
  border: string;
  surface: string;
  brand: string;
  brandSoft: string;
  ice: string;
  success: string;
  warn: string;
  danger: string;
}

export function readChartTokens(): ChartTokens {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string) => cs.getPropertyValue(name).trim();
  return {
    palette: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => v(`--chart-${i}`)),
    text: v("--text"),
    text2: v("--text-2"),
    text3: v("--text-3"),
    border: v("--border"),
    surface: v("--surface"),
    brand: v("--brand"),
    brandSoft: v("--brand-soft"),
    ice: v("--accent-ice"),
    success: v("--success"),
    warn: v("--warn"),
    danger: v("--danger"),
  };
}

/** Base option fragments merged under every chart's option. */
export function baseOption(t: ChartTokens): Record<string, unknown> {
  return {
    color: t.palette,
    animationDurationUpdate: 380,
    animationEasingUpdate: "cubicOut" as const,
    textStyle: { fontFamily: "inherit", color: t.text2 },
    grid: { left: 8, right: 12, top: 28, bottom: 4, containLabel: true },
    axisPointer: { lineStyle: { color: t.text3 }, shadowStyle: { color: "rgba(127,127,127,0.06)" } },
    categoryAxis: {},
  };
}

export function axisDefaults(t: ChartTokens) {
  return {
    axisLine: { lineStyle: { color: t.border } },
    axisTick: { show: false },
    axisLabel: { color: t.text3, fontSize: 11.5 },
    splitLine: { lineStyle: { color: t.border, type: "solid" as const } },
  };
}

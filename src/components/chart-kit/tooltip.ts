/**
 * The signature tooltip (iron rule 7) — one dark card on every chart, both themes.
 * ECharts renders tooltips as DOM, so CSS variables resolve here (unlike canvas).
 */
import { formatDelta, formatValue, type FormatKind, type GoodDirection } from "@/lib/format";

export interface TooltipMetric {
  id: string;
  label: string;
  format: FormatKind;
  goodDirection: GoodDirection;
}

export interface TooltipRowPayload {
  row?: Record<string, string | number | null>;
}

const wrap = (inner: string) =>
  `<div style="background:var(--tooltip-bg);border:1px solid var(--tooltip-border);border-radius:10px;` +
  `padding:10px 12px;min-width:200px;max-width:300px;box-shadow:var(--shadow-pop);` +
  `font-family:inherit;line-height:1.45">${inner}</div>`;

const titleHtml = (s: string) =>
  `<div style="font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--tooltip-text-2);margin-bottom:6px">${esc(s)}</div>`;

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function chip(text: string, tone: "good" | "bad" | "flat"): string {
  const color = tone === "good" ? "var(--success)" : tone === "bad" ? "var(--danger)" : "var(--tooltip-text-2)";
  return `<span style="color:${color};font-size:11px;font-variant-numeric:tabular-nums;margin-left:8px">${esc(text)}</span>`;
}

function valueRow(marker: string, label: string, valueHtml: string): string {
  return (
    `<div style="display:flex;align-items:baseline;justify-content:space-between;gap:14px;margin-top:3px">` +
    `<span style="font-size:12px;color:var(--tooltip-text-2);display:inline-flex;align-items:center;gap:6px">${marker}${esc(label)}</span>` +
    `<span style="font-size:13px;font-weight:600;color:var(--tooltip-text);font-variant-numeric:tabular-nums">${valueHtml}</span></div>`
  );
}

function dot(color: string): string {
  return `<span style="display:inline-block;width:7px;height:7px;border-radius:99px;background:${color}"></span>`;
}

/** Rank + share-of-total context line (categorical charts inject __rank/__rank_total/__share_pct). */
function metaHtml(row: Record<string, string | number | null> | undefined): string {
  if (!row) return "";
  const rank = row["__rank"];
  const total = row["__rank_total"];
  const share = row["__share_pct"];
  const parts: string[] = [];
  if (typeof rank === "number" && typeof total === "number") parts.push(`#${rank} of ${total}`);
  if (typeof share === "number") parts.push(`${share}% of total`);
  if (!parts.length) return "";
  return `<div style="font-size:11px;color:var(--tooltip-text-2);font-variant-numeric:tabular-nums;margin-top:5px">${esc(parts.join(" · "))}</div>`;
}

function drillHintHtml(name?: string): string {
  const target = name ? `Click to drill into “${esc(name)}”` : "Click to drill down";
  return (
    `<div style="margin-top:8px;padding-top:7px;border-top:1px solid var(--tooltip-border);` +
    `font-size:11px;color:var(--accent-ice);display:flex;align-items:center;gap:6px">` +
    `<span style="font-size:12px">↳</span>${target}</div>`
  );
}

interface AxisParam {
  axisValueLabel?: string;
  seriesName?: string;
  color?: string;
  data?: TooltipRowPayload & { value?: unknown };
  value?: unknown;
}

/**
 * Axis-trigger formatter for time/category charts. Shows each series value and,
 * when the row payload carries `${id}__target` / `${id}__ly`, the delta chips.
 */
export function axisTooltip(metrics: TooltipMetric[], opts: { drillHint?: boolean; titleFormat?: (s: string) => string } = {}) {
  return (params: AxisParam[] | AxisParam): string => {
    const list = Array.isArray(params) ? params : [params];
    const first = list[0];
    if (!first) return "";
    const title = opts.titleFormat
      ? opts.titleFormat(first.axisValueLabel ?? "")
      : (first.axisValueLabel ?? "");
    let body = titleHtml(title);
    list.forEach((p, i) => {
      const m = metrics[Math.min(i, metrics.length - 1)];
      if (!m) return;
      const row = p.data?.row;
      const raw = row?.[m.id] ?? (Array.isArray(p.value) ? (p.value as unknown[])[1] : p.value);
      const val = typeof raw === "number" ? raw : raw == null ? null : Number(raw);
      let valueHtml = esc(formatValue(val, m.format));
      if (row) {
        const target = row[`${m.id}__target`];
        const ly = row[`${m.id}__ly`];
        if (typeof target === "number") {
          const d = formatDelta(val, target, m.format, m.goodDirection);
          valueHtml += chip(`${d.pct} vs plan`, d.tone);
        }
        if (typeof ly === "number") {
          const d = formatDelta(val, ly, m.format, m.goodDirection);
          valueHtml += chip(`${d.pct} YoY`, d.tone);
        }
      }
      body += valueRow(dot(p.color ?? "var(--brand)"), p.seriesName ?? m.label, valueHtml);
    });
    if (opts.drillHint) body += drillHintHtml(title);
    return wrap(body);
  };
}

interface ItemParam {
  name?: string;
  seriesName?: string;
  color?: string;
  data?: TooltipRowPayload & { value?: unknown };
  value?: unknown;
}

/** Item-trigger formatter for bars/scatter/heatmap cells. */
export function itemTooltip(
  metrics: TooltipMetric[],
  opts: {
    drillHint?: boolean;
    /** pull extra labelled values out of the row (e.g. scatter x/y/size) */
    extra?: { key: string; label: string; format: FormatKind }[];
    title?: (p: ItemParam) => string;
  } = {},
) {
  return (p: ItemParam): string => {
    const title = opts.title ? opts.title(p) : (p.name ?? p.seriesName ?? "");
    let body = titleHtml(title);
    const row = p.data?.row;
    const primary = metrics[0];
    if (primary) {
      const raw = row?.[primary.id] ?? (Array.isArray(p.value) ? (p.value as unknown[]).at(-1) : p.value);
      const val = typeof raw === "number" ? raw : raw == null ? null : Number(raw);
      let valueHtml = esc(formatValue(val, primary.format));
      if (row) {
        const target = row[`${primary.id}__target`];
        if (typeof target === "number") {
          const d = formatDelta(val, target, primary.format, primary.goodDirection);
          valueHtml += chip(`${d.pct} vs plan`, d.tone);
        }
        const ly = row[`${primary.id}__ly`];
        if (typeof ly === "number") {
          const d = formatDelta(val, ly, primary.format, primary.goodDirection);
          valueHtml += chip(`${d.pct} YoY`, d.tone);
        }
      }
      body += valueRow(dot(p.color ?? "var(--brand)"), primary.label, valueHtml);
    }
    for (const ex of opts.extra ?? []) {
      const raw = row?.[ex.key];
      const val = typeof raw === "number" ? raw : raw == null ? null : Number(raw);
      body += valueRow("", ex.label, esc(formatValue(val, ex.format)));
    }
    body += metaHtml(row);
    if (opts.drillHint) body += drillHintHtml(title);
    return wrap(body);
  };
}

/** Shared ECharts tooltip option shell — our card supplies all chrome. */
export function tooltipShell(trigger: "axis" | "item") {
  return {
    trigger,
    backgroundColor: "transparent",
    borderWidth: 0,
    padding: 0,
    // Keep the tooltip below app overlays (Ask AI z-120, drill menu z-95, etc.)
    // so it can never linger on top of a panel/modal as a stuck floating card.
    extraCssText: "box-shadow:none; z-index: 30;",
    appendToBody: true,
    confine: true,
    showDelay: 45,
    transitionDuration: 0.15,
  };
}

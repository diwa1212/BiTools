/**
 * Indian business formatting — the ONLY place numbers are formatted (iron rule 6).
 * ₹ Cr/Lakh auto-scale, 1,23,456 grouping, tonnes/Gcal units, signed deltas.
 */

export type FormatKind =
  | "currency_inr"
  | "number"
  | "percent"
  | "tonnes"
  | "kg_per_thm"
  | "gcal_per_tcs"
  | "days"
  | "hours"
  | "minutes"
  | "count";

const inFmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inFmt1 = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 0,
});
const inFmt2 = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

export const EM_DASH = "—";

function isNil(v: number | null | undefined): v is null | undefined {
  return v === null || v === undefined || Number.isNaN(v);
}

/** 1234567 → "12,34,567" (Indian grouping) */
export function formatIndian(v: number | null | undefined, decimals: 0 | 1 | 2 = 0): string {
  if (isNil(v)) return EM_DASH;
  const f = decimals === 0 ? inFmt : decimals === 1 ? inFmt1 : inFmt2;
  return f.format(v);
}

/** Amount in ₹ (absolute rupees) → "₹ 12.4 Cr" | "₹ 86.2 L" | "₹ 4,500" */
export function formatINR(v: number | null | undefined): string {
  if (isNil(v)) return EM_DASH;
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (abs >= 1e7) return `${sign}₹ ${inFmt2.format(abs / 1e7)} Cr`;
  if (abs >= 1e5) return `${sign}₹ ${inFmt1.format(abs / 1e5)} L`;
  if (abs >= 1e3) return `${sign}₹ ${inFmt.format(abs)}`;
  return `${sign}₹ ${inFmt1.format(abs)}`;
}

/** Tonnes → "842 t" | "12.6 kt" | "5.41 MT" */
export function formatTonnes(v: number | null | undefined): string {
  if (isNil(v)) return EM_DASH;
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (abs >= 1e6) return `${sign}${inFmt2.format(abs / 1e6)} MT`;
  if (abs >= 1e4) return `${sign}${inFmt1.format(abs / 1e3)} kt`;
  return `${sign}${inFmt.format(abs)} t`;
}

export function formatPercent(v: number | null | undefined, decimals: 0 | 1 | 2 = 1): string {
  if (isNil(v)) return EM_DASH;
  return `${formatIndian(v, decimals)}%`;
}

/** Central dispatcher — every metric renders through this. */
export function formatValue(v: number | null | undefined, kind: FormatKind): string {
  if (isNil(v)) return EM_DASH;
  switch (kind) {
    case "currency_inr":
      return formatINR(v);
    case "percent":
      return formatPercent(v);
    case "tonnes":
      return formatTonnes(v);
    case "kg_per_thm":
      return `${formatIndian(v, 0)} kg/thm`;
    case "gcal_per_tcs":
      return `${formatIndian(v, 2)} Gcal/tcs`;
    case "days":
      return `${formatIndian(v, 1)} d`;
    case "hours":
      return `${formatIndian(v, 1)} h`;
    case "minutes":
      return `${formatIndian(v, 0)} min`;
    case "count":
      return formatIndian(v, 0);
    case "number":
      return formatIndian(Math.abs(v) < 10 ? v : v, Math.abs(v) < 10 ? 2 : Math.abs(v) < 100 ? 1 : 0);
  }
}

export type GoodDirection = "up" | "down";

/** Signed delta with direction glyph; tone says whether it's good news. */
export function formatDelta(
  current: number | null | undefined,
  reference: number | null | undefined,
  kind: FormatKind,
  good: GoodDirection,
): { text: string; pct: string; tone: "good" | "bad" | "flat" } {
  if (isNil(current) || isNil(reference) || reference === 0) {
    return { text: EM_DASH, pct: EM_DASH, tone: "flat" };
  }
  const diff = current - reference;
  const pct = (diff / Math.abs(reference)) * 100;
  if (Math.abs(pct) < 0.05) return { text: "0", pct: "0%", tone: "flat" };
  const glyph = diff > 0 ? "▲" : "▼";
  const tone: "good" | "bad" = diff > 0 === (good === "up") ? "good" : "bad";
  return {
    text: `${glyph} ${formatValue(Math.abs(diff), kind)}`,
    pct: `${glyph} ${formatPercent(Math.abs(pct))}`,
    tone,
  };
}

/** "2026-04-01" → "1 Apr ’26"; month strings "2026-04" → "Apr ’26" */
export function formatPeriodLabel(iso: string): string {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parts = iso.split("-");
  const y = parts[0] ?? "";
  const m = parts[1] ?? "01";
  const d = parts[2];
  const mi = Math.max(0, Math.min(11, parseInt(m, 10) - 1));
  const yy = `’${y.slice(2)}`;
  if (d) return `${parseInt(d, 10)} ${months[mi]} ${yy}`;
  return `${months[mi]} ${yy}`;
}

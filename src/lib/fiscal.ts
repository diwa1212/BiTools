/**
 * Indian fiscal calendar (Apr–Mar) + IST business-time helpers.
 * Dates flow through the app as ISO strings ("2026-04-01"); these helpers do the FY math.
 */

/** FY named by end year: Apr 2025 – Mar 2026 = "FY26" */
export function fyLabel(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  if (!y || !m) return "";
  const endYear = m >= 4 ? y + 1 : y;
  return `FY${String(endYear).slice(2)}`;
}

export function fyOf(isoDate: string): number {
  const [y, m] = isoDate.split("-").map(Number);
  if (!y || !m) return 0;
  return m >= 4 ? y + 1 : y;
}

/** FY26 → { start: "2025-04-01", end: "2026-03-31" } */
export function fyRange(fyEndYear: number): { start: string; end: string } {
  return { start: `${fyEndYear - 1}-04-01`, end: `${fyEndYear}-03-31` };
}

/** Fiscal quarter 1–4 (Q1 = Apr–Jun) */
export function fyQuarter(isoDate: string): number {
  const m = Number(isoDate.split("-")[1] ?? 1);
  return Math.floor(((m + 8) % 12) / 3) + 1;
}

/** Fiscal month index 1–12 (1 = April) */
export function fyMonthIndex(isoDate: string): number {
  const m = Number(isoDate.split("-")[1] ?? 1);
  return ((m + 8) % 12) + 1;
}

export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function shiftYears(isoDate: string, years: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return `${(y ?? 2026) + years}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export type PeriodPreset = "mtd" | "qtd" | "fytd" | "last_30d" | "last_12m" | "fy";

/** Resolve a preset against an anchor date (default: latest seeded day). */
export function resolvePeriod(
  preset: PeriodPreset,
  anchor: string,
): { start: string; end: string } {
  const [y, m] = anchor.split("-").map(Number);
  const yy = y ?? 2026;
  const mm = m ?? 1;
  switch (preset) {
    case "mtd":
      return { start: `${yy}-${String(mm).padStart(2, "0")}-01`, end: anchor };
    case "qtd": {
      const qStartMonth = mm >= 4 ? 4 + Math.floor((mm - 4) / 3) * 3 : mm >= 1 && mm <= 3 ? 1 : 4;
      const qsm = mm >= 4 ? qStartMonth : 1;
      return { start: `${yy}-${String(qsm).padStart(2, "0")}-01`, end: anchor };
    }
    case "fytd": {
      const start = mm >= 4 ? `${yy}-04-01` : `${yy - 1}-04-01`;
      return { start, end: anchor };
    }
    case "last_30d":
      return { start: addDays(anchor, -29), end: anchor };
    case "last_12m":
      return { start: addDays(anchor, -364), end: anchor };
    case "fy":
      return fyRange(fyOf(anchor));
  }
}

/** Plant shifts: A 06–14, B 14–22, C 22–06 (IST). */
export const SHIFTS = ["A", "B", "C"] as const;
export type Shift = (typeof SHIFTS)[number];

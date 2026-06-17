"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { resolvePeriod, type PeriodPreset } from "@/lib/fiscal";
import type { FilterSpec, Grain } from "@/semantics/types";

/** Iron rule 4: drill state lives in the URL — filters, period, drill path are shareable. */

export const PERIOD_PRESETS: { id: PeriodPreset; label: string }[] = [
  { id: "mtd", label: "MTD" },
  { id: "qtd", label: "QTD" },
  { id: "fytd", label: "FYTD" },
  { id: "last_30d", label: "30D" },
  { id: "last_12m", label: "12M" },
];

export const DEFAULT_PRESET: PeriodPreset = "last_12m";

export function defaultGrain(preset: PeriodPreset): Grain {
  switch (preset) {
    case "mtd":
    case "last_30d":
      return "day";
    case "qtd":
      return "day";
    default:
      return "month";
  }
}

export function usePeriodState(anchor: string): {
  preset: PeriodPreset;
  period: { start: string; end: string };
  grain: Grain;
  setPreset: (p: PeriodPreset) => void;
} {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = sp.get("p");
  const preset: PeriodPreset = PERIOD_PRESETS.some((x) => x.id === raw)
    ? (raw as PeriodPreset)
    : DEFAULT_PRESET;
  const setPreset = useCallback(
    (p: PeriodPreset) => {
      const next = new URLSearchParams(sp.toString());
      next.set("p", p);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [sp, router, pathname],
  );
  return { preset, period: resolvePeriod(preset, anchor), grain: defaultGrain(preset), setPreset };
}

/** filters in URL: f=dim~val1,val2|dim2~val (URL-encoded parts) */
export function parseFilters(sp: URLSearchParams): FilterSpec[] {
  const raw = sp.get("f");
  if (!raw) return [];
  const out: FilterSpec[] = [];
  for (const part of raw.split("|")) {
    const [dim, vals] = part.split("~");
    if (!dim || !vals) continue;
    out.push({
      dimension: decodeURIComponent(dim),
      op: "in",
      values: vals.split(",").map((v) => decodeURIComponent(v)),
    });
  }
  return out;
}

export function serializeFilters(filters: FilterSpec[]): string | null {
  if (!filters.length) return null;
  return filters
    .map(
      (f) =>
        `${encodeURIComponent(f.dimension)}~${f.values.map((v) => encodeURIComponent(String(v))).join(",")}`,
    )
    .join("|");
}

export function useFilterState(): {
  filters: FilterSpec[];
  addFilter: (dim: string, value: string) => void;
  removeFilter: (dim: string) => void;
  clearFilters: () => void;
} {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = parseFilters(new URLSearchParams(sp.toString()));

  const apply = useCallback(
    (next: FilterSpec[]) => {
      const params = new URLSearchParams(sp.toString());
      const s = serializeFilters(next);
      if (s) params.set("f", s);
      else params.delete("f");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [sp, router, pathname],
  );

  return {
    filters,
    addFilter: (dim, value) => {
      const rest = filters.filter((f) => f.dimension !== dim);
      apply([...rest, { dimension: dim, op: "in", values: [value] }]);
    },
    removeFilter: (dim) => apply(filters.filter((f) => f.dimension !== dim)),
    clearFilters: () => apply([]),
  };
}

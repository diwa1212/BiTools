"use client";

import { useState } from "react";
import { ExplainDialog } from "@/components/ai/explain-dialog";
import { KpiCard } from "@/components/chart-kit/kpi-card";
import type { GoodDirection } from "@/lib/format";
import type { ChartData } from "@/lib/use-query-api";

/** stub heuristic until the anomaly service (Day 5): >3% on the wrong side of plan */
export function offPlan(value: number | null, target: number | null, good: GoodDirection): boolean {
  if (value === null || target === null || target === 0) return false;
  const pct = ((value - target) / Math.abs(target)) * 100;
  return good === "up" ? pct < -3 : pct > 3;
}

export function KpiStrip({
  metricIds,
  kpis,
  hrefFor,
  period,
}: {
  metricIds: string[];
  kpis: ChartData;
  hrefFor?: (metricId: string) => string | undefined;
  /** enables the anomaly → Explain Change flow */
  period?: { start: string; end: string };
}) {
  const row = kpis.result?.rows[0];
  const [explainId, setExplainId] = useState<string | null>(null);
  const explainMeta = explainId ? kpis.result?.meta.metrics.find((m) => m.id === explainId) : undefined;
  return (
    // Columns track the KPI count: auto-fit collapses unused tracks so a 5-KPI
    // module (Quality, SCM) fills the row evenly instead of leaving a gap.
    <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" }}>
      {metricIds.map((id) => {
        const meta = kpis.result?.meta.metrics.find((m) => m.id === id);
        const value = (row?.[id] as number | null) ?? null;
        const target = (row?.[`${id}__target`] as number | null) ?? null;
        return (
          <KpiCard
            key={id}
            label={meta?.label ?? id}
            value={value}
            format={meta?.format ?? "number"}
            goodDirection={meta?.goodDirection ?? "up"}
            target={target}
            ly={(row?.[`${id}__ly`] as number | null) ?? null}
            anomaly={offPlan(value, target, meta?.goodDirection ?? "up")}
            onExplain={period ? () => setExplainId(id) : undefined}
            href={hrefFor?.(id)}
            loading={kpis.loading}
          />
        );
      })}
      {explainId && explainMeta && period && (
        <div className="col-span-full">
          <ExplainDialog
            metricId={explainId}
            format={explainMeta.format}
            goodDirection={explainMeta.goodDirection}
            period={period}
            onClose={() => setExplainId(null)}
          />
        </div>
      )}
    </div>
  );
}

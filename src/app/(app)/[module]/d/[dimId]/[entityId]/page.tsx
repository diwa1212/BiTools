"use client";

/** Generic drill-through detail page: any dimension member, any module (iron rule 4: URL-addressable). */
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useAnchor } from "@/app/providers";
import { ChartCard } from "@/components/chart-kit/chart-card";
import { RecordsTable } from "@/components/chart-kit/records-table";
import { TrendChart } from "@/components/chart-kit/trend-chart";
import { KpiStrip } from "@/components/module/kpi-strip";
import { formatPeriodLabel } from "@/lib/format";
import { EMPTY_CHART_DATA, useSemanticQueries } from "@/lib/use-query-api";
import { usePeriodState } from "@/lib/url-state";
import { getDimension, modules } from "@/semantics/catalog";
import { dimValidForMetrics } from "@/semantics/helpers";
import type { FilterSpec, ModuleId } from "@/semantics/types";

export default function EntityDetailPage() {
  const params = useParams<{ module: string; dimId: string; entityId: string }>();
  const moduleId = params.module as ModuleId;
  const dimId = decodeURIComponent(params.dimId ?? "");
  const entityId = decodeURIComponent(params.entityId ?? "");
  const anchor = useAnchor();
  const { period, grain } = usePeriodState(anchor);

  const mod = modules[moduleId];
  const dim = getDimension(dimId)?.dimension;

  const entityFilter: FilterSpec[] = [{ dimension: dimId, op: "eq", values: [entityId] }];
  const kpiIds = (mod?.overviewKpis ?? []).filter((id) => dimValidForMetrics(dimId, [id]));
  const trendMetric = kpiIds[0];
  const recordsDef = mod?.records.find((r) => r.dimensions.includes(dimId));

  const [label = EMPTY_CHART_DATA, kpis = EMPTY_CHART_DATA, trend = EMPTY_CHART_DATA] =
    useSemanticQueries([
      trendMetric ? { metrics: [trendMetric], dimensions: [dimId], filters: entityFilter, period, limit: 1 } : null,
      kpiIds.length ? { metrics: kpiIds, period, compare: "both", filters: entityFilter } : null,
      trendMetric ? { metrics: [trendMetric], period, grain, compare: "target", filters: entityFilter } : null,
    ]);

  if (!mod || !dim) {
    return (
      <div className="py-20 text-center text-body text-text-2">
        Unknown drill target.{" "}
        <Link href="/" className="text-brand underline-offset-2 hover:underline">
          Back to Plant Pulse
        </Link>
      </div>
    );
  }

  const entityLabel = String(label.result?.rows[0]?.[dimId] ?? entityId);
  const trendMeta = trend.result?.meta.metrics[0];

  return (
    <div className="space-y-4">
      <header>
        <Link
          href={`/${moduleId}`}
          className="inline-flex items-center gap-1.5 text-ui text-text-3 transition-colors duration-150 hover:text-text-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> {mod.label}
        </Link>
        <div className="mt-1 flex items-center gap-2.5">
          <h1 className="text-xl font-semibold text-text">{entityLabel}</h1>
          <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-label font-medium text-brand-strong">
            {dim.label}
          </span>
        </div>
      </header>

      {kpiIds.length > 0 ? (
        <KpiStrip metricIds={kpiIds} kpis={kpis} />
      ) : (
        <p className="rounded-[10px] border border-border bg-surface px-4 py-3 text-body text-text-2">
          No {mod.label} KPIs apply directly to this dimension.
        </p>
      )}

      {trendMetric && trendMeta && (
        <ChartCard
          title={`${trendMeta.label} — trend`}
          info={`${trendMeta.label} for ${entityLabel}, with plan where defined.`}
          footnote={`${formatPeriodLabel(period.start)} – ${formatPeriodLabel(period.end)}`}
          result={trend.result}
        >
          <TrendChart q={trend} metricIds={[trendMetric]} area showTarget ariaLabel={`${trendMeta.label} trend for ${entityLabel}`} />
        </ChartCard>
      )}

      {recordsDef && (
        <ChartCard title={recordsDef.label} info={`Source documents for ${entityLabel} in the selected period.`}>
          <RecordsTable recordsId={`${moduleId}.${recordsDef.id}`} filters={entityFilter} period={period} />
        </ChartCard>
      )}
    </div>
  );
}

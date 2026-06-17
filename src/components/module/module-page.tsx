"use client";

/**
 * The shared module template (iron rule 3): Overview / Explorer / Records,
 * driven entirely by src/semantics/{module}.ts + src/semantics/ui.ts.
 */
import { useCallback, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useAnchor } from "@/app/providers";
import { ChartCard } from "@/components/chart-kit/chart-card";
import { RecordsTable } from "@/components/chart-kit/records-table";
import type { PointClick } from "@/components/chart-kit/echart";
import { ChartGrid } from "./chart-grid";
import { DecompositionTree } from "./decomposition-tree";
import { DrillMenu, type DrillTarget } from "./drill-menu";
import { FilterChips } from "./filter-chips";
import { FilterMenu } from "./filter-menu";
import { KpiStrip } from "./kpi-strip";
import { useToast } from "@/components/ui/toast";
import { formatPeriodLabel } from "@/lib/format";
import { EMPTY_CHART_DATA, useSemanticQueries } from "@/lib/use-query-api";
import { serializeFilters, useFilterState, usePeriodState } from "@/lib/url-state";
import { getDimension, getMetric, modules } from "@/semantics/catalog";
import { filtersForMetrics } from "@/semantics/helpers";
import { moduleUi } from "@/semantics/ui";
import type { ModuleId, QuerySpec } from "@/semantics/types";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "explorer", label: "Explorer" },
  { id: "records", label: "Records" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function useTab(): [TabId, (t: TabId) => void] {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = sp.get("tab");
  const tab: TabId = TABS.some((t) => t.id === raw) ? (raw as TabId) : "overview";
  const setTab = useCallback(
    (t: TabId) => {
      const next = new URLSearchParams(sp.toString());
      next.set("tab", t);
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    },
    [sp, router, pathname],
  );
  return [tab, setTab];
}

export function ModulePage({ moduleId }: { moduleId: ModuleId }) {
  const mod = modules[moduleId];
  const ui = moduleUi[moduleId];
  const anchor = useAnchor();
  const { period, grain } = usePeriodState(anchor);
  const { filters, addFilter, removeFilter, clearFilters } = useFilterState();
  const [tab, setTab] = useTab();

  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const toast = useToast();
  const [drill, setDrill] = useState<DrillTarget | null>(null);

  // Filter + optionally switch tab in a single URL update (avoids racing replaces).
  const applyFilter = useCallback(
    (dim: string, id: string, nextTab?: string) => {
      const params = new URLSearchParams(sp.toString());
      const next = [...filters.filter((f) => f.dimension !== dim), { dimension: dim, op: "in" as const, values: [id] }];
      const s = serializeFilters(next);
      if (s) params.set("f", s);
      else params.delete("f");
      if (nextTab) params.set("tab", nextTab);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [sp, filters, router, pathname],
  );

  const onDrill = useCallback((dim: string, metricId: string, p: PointClick) => {
    const id = p.row?.[`${dim}__id`];
    if (typeof id !== "string" || id.length === 0) return;
    setDrill({
      dim,
      dimLabel: getDimension(dim)?.dimension.label ?? dim,
      name: p.name ?? id,
      entityId: id,
      metricLabel: getMetric(metricId)?.metric.label ?? metricId,
      x: p.x ?? (typeof window !== "undefined" ? window.innerWidth / 2 : 400),
      y: p.y ?? 240,
    });
  }, []);

  const kpiIds = mod.overviewKpis;

  const chartSpecs: (QuerySpec | null)[] = (ui?.charts ?? []).map((block) => {
    if (tab !== "overview") return null;
    const base: QuerySpec = {
      metrics: block.metrics,
      dimensions: block.dimensions,
      period,
      filters: filtersForMetrics(block.metrics, filters),
    };
    if (block.kind === "trend") {
      base.grain = grain;
      base.compare = block.showTarget && block.showLy ? "both" : block.showTarget ? "target" : block.showLy ? "ly" : null;
    }
    return base;
  });

  const [kpis = EMPTY_CHART_DATA, ...chartQueries] = useSemanticQueries([
    tab === "overview" ? { metrics: kpiIds, period, compare: "both", filters: filtersForMetrics(kpiIds, filters) } : null,
    ...chartSpecs,
  ]);

  const footnote = `${formatPeriodLabel(period.start)} – ${formatPeriodLabel(period.end)}`;

  return (
    <div className="animate-rise space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-h1 text-text">{mod.label}</h1>
          <p className="mt-0.5 max-w-2xl text-body text-text-2">{mod.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FilterChips filters={filters} onRemove={removeFilter} onClear={clearFilters} />
          <FilterMenu
            dims={ui?.explorerDims ?? []}
            metricIds={kpiIds}
            period={period}
            onPick={(dim, id) => {
              addFilter(dim, id);
              toast.push({ tone: "success", title: "Filtered", desc: `${getDimension(dim)?.dimension.label ?? dim}: ${id}` });
            }}
          />
        </div>
      </header>

      <div className="flex rounded-[9px] border border-border bg-surface p-0.5" role="tablist" aria-label={`${mod.label} views`}>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-[7px] px-3.5 py-1.5 text-ui transition-colors duration-150 ${
              tab === t.id ? "bg-brand-soft font-medium text-brand-strong" : "text-text-3 hover:text-text-2"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <KpiStrip metricIds={kpiIds} kpis={kpis} period={period} />
          {ui ? (
            <ChartGrid
              blocks={ui.charts}
              queries={chartQueries}
              moduleId={moduleId}
              footnote={footnote}
              onDrill={onDrill}
            />
          ) : (
            <p className="rounded-[10px] border border-border bg-surface px-4 py-3 text-body text-text-2">
              Charts for this module are coming soon — the KPIs above are already live.
            </p>
          )}
        </>
      )}

      {tab === "explorer" && (
        <DecompositionTree
          moduleId={moduleId}
          defaultMetric={ui?.explorerMetric ?? kpiIds[0] ?? ""}
          dims={ui?.explorerDims ?? []}
          period={period}
          pageFilters={filters}
        />
      )}

      {tab === "records" && (
        <div className="space-y-4">
          {mod.records.map((r) => (
            <ChartCard key={r.id} title={r.label} info={`Underlying documents (${r.table}) for the current period and filters.`}>
              <RecordsTable
                recordsId={`${moduleId}.${r.id}`}
                period={period}
                filters={filters.filter((f) => r.dimensions.includes(f.dimension))}
              />
            </ChartCard>
          ))}
        </div>
      )}

      <DrillMenu
        target={drill}
        onClose={() => setDrill(null)}
        onFilter={(t) => {
          addFilter(t.dim, t.entityId);
          toast.push({ tone: "success", title: "Filtered", desc: `${t.dimLabel}: ${t.name}` });
        }}
        onViewRecords={(t) => {
          applyFilter(t.dim, t.entityId, "records");
          toast.push({ tone: "info", title: "Showing records", desc: `Documents for ${t.name}` });
        }}
        onOpenEntity={(t) => {
          router.push(`/${moduleId}/d/${encodeURIComponent(t.dim)}/${encodeURIComponent(t.entityId)}`);
        }}
        onExplain={(t) => {
          window.dispatchEvent(
            new CustomEvent("elitia:ask", {
              detail: {
                question: `Interpret ${t.metricLabel} for ${t.name} (${t.dimLabel}): how does it compare to plan, what is the recent trend, and what is the single biggest driver behind it? Be specific and lead with the verdict, not the raw number.`,
              },
            }),
          );
          toast.push({ tone: "info", title: "Asked AI", desc: `Interpreting ${t.name}` });
        }}
      />
    </div>
  );
}

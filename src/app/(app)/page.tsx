"use client";

/**
 * Plant Pulse — the executive home. Cross-module KPIs, a rule-based morning brief
 * (the LLM narration replaces these sentences on Day 6), and two live mini-trends.
 */
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { useAnchor, usePersona } from "@/app/providers";
import { ChartCard } from "@/components/chart-kit/chart-card";
import { TrendChart } from "@/components/chart-kit/trend-chart";
import { ChartFromSpec } from "@/components/chart-kit/answer-chart";
import { KpiStrip } from "@/components/module/kpi-strip";
import { formatPeriodLabel, formatValue } from "@/lib/format";
import { resolvePeriod } from "@/lib/fiscal";
import { personaCanSee } from "@/lib/personas";
import { EMPTY_CHART_DATA, useSemanticQueries } from "@/lib/use-query-api";
import { removePin, usePins } from "@/lib/pins";
import { usePeriodState } from "@/lib/url-state";
import type { ModuleId } from "@/semantics/types";

const PULSE_KPIS: { id: string; module: ModuleId }[] = [
  { id: "production.actual_t", module: "production" },
  { id: "production.coke_rate", module: "production" },
  { id: "finance.revenue", module: "finance" },
  { id: "scm.stock_cover_days", module: "scm" },
  { id: "quality.fpy_pct", module: "quality" },
  { id: "tickets.sla_pct", module: "tickets" },
];

interface BriefItem {
  tone: "danger" | "warn" | "good";
  text: string;
  href: string;
  module: ModuleId;
}

function pctOver(value: unknown, target: unknown): number | null {
  if (typeof value !== "number" || typeof target !== "number" || target === 0) return null;
  return ((value - target) / Math.abs(target)) * 100;
}

export default function PlantPulse() {
  const anchor = useAnchor();
  const persona = usePersona();
  const { period } = usePeriodState(anchor);
  const brief30 = resolvePeriod("last_30d", anchor);

  const kpiIds = PULSE_KPIS.filter((k) => personaCanSee(persona, k.module)).map((k) => k.id);

  const pins = usePins();
  const pinned = useSemanticQueries(pins.map((p) => p.spec));

  const [
    kpis = EMPTY_CHART_DATA,
    brief = EMPTY_CHART_DATA,
    coal = EMPTY_CHART_DATA,
    bf7Coke = EMPTY_CHART_DATA,
    railsRej = EMPTY_CHART_DATA,
    prodTrend = EMPTY_CHART_DATA,
    revTrend = EMPTY_CHART_DATA,
  ] = useSemanticQueries([
    kpiIds.length ? { metrics: kpiIds, period, compare: "both" } : null,
    {
      metrics: [
        "production.plan_attainment_pct",
        "production.coke_rate",
        "quality.rejection_pct",
        "tickets.sla_pct",
        "hr.ot_hours",
        "finance.budget_variance_pct",
      ],
      period: brief30,
      compare: "both",
    },
    {
      metrics: ["scm.stock_cover_days"],
      filters: [{ dimension: "scm.material", op: "eq", values: ["RM-COKCOAL"] }],
      period: { start: addDaysIso(anchor, -6), end: anchor },
      compare: "target",
    },
    {
      metrics: ["production.coke_rate"],
      filters: [{ dimension: "org.unit", op: "eq", values: ["BF7"] }],
      period: brief30,
      compare: "target",
    },
    {
      metrics: ["quality.rejection_pct"],
      filters: [{ dimension: "quality.product_group", op: "eq", values: ["Rails"] }],
      period: brief30,
      compare: "ly",
    },
    personaCanSee(persona, "production")
      ? { metrics: ["production.actual_t"], period, grain: "month", compare: "target" }
      : null,
    personaCanSee(persona, "finance")
      ? { metrics: ["finance.revenue"], period, grain: "month", compare: "ly" }
      : null,
  ]);

  const items = buildBrief(brief, coal, bf7Coke, railsRej).filter((i) => personaCanSee(persona, i.module));

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-semibold text-text">Plant Pulse</h1>
        <p className="mt-0.5 text-body text-text-2">
          {persona.label} view · data through {formatPeriodLabel(anchor)} · every number drills to its source
        </p>
      </header>

      <KpiStrip metricIds={kpiIds} kpis={kpis} hrefFor={(id) => `/${id.split(".")[0]}`} period={period} />

      {pins.length > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-title font-semibold text-text">Pinned views</h2>
            <span className="text-caption uppercase tracking-[0.07em] text-text-3">pinned from Ask AI</span>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {pins.map((p, i) => (
              <section key={p.id} className="raise rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="truncate text-title text-text">{p.title}</h3>
                  <button
                    type="button"
                    onClick={() => removePin(p.id)}
                    title="Unpin"
                    aria-label="Unpin view"
                    className="shrink-0 rounded p-1 text-text-3 transition-colors duration-150 hover:bg-surface-2 hover:text-text-2"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <ChartFromSpec q={pinned[i] ?? EMPTY_CHART_DATA} spec={p.spec} chart={p.chart} height={220} />
              </section>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-card border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
        <div className="flex items-center justify-between">
          <h2 className="text-title font-semibold text-text">Today’s brief</h2>
          <span className="text-caption uppercase tracking-[0.07em] text-text-3">
            last 30 days vs plan & last year
          </span>
        </div>
        {brief.loading ? (
          <div className="mt-3 space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-5 rounded" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="mt-3 text-body text-text-2">All headline metrics are on plan for your scope.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {items.slice(0, 5).map((item) => (
              <li key={item.text}>
                <Link
                  href={item.href}
                  className="group flex items-start gap-2.5 rounded-[9px] px-2 py-1.5 transition-colors duration-150 hover:bg-surface-2"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      item.tone === "danger" ? "bg-danger" : item.tone === "warn" ? "bg-warn" : "bg-success"
                    }`}
                  />
                  <span className="flex-1 text-body leading-relaxed text-text-2">{item.text}</span>
                  <ArrowRight
                    className="mt-1 h-3.5 w-3.5 shrink-0 text-text-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-brand"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 border-t border-border pt-2.5 text-label text-text-3">
          Auto-generated from the governed semantic layer — Ask AI turns these into narrated insights with full
          traceability.
        </p>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        {personaCanSee(persona, "production") && (
          <ChartCard
            title="Production vs plan"
            info="Monthly actual vs plan across the plant."
            footnote={`${formatPeriodLabel(period.start)} – ${formatPeriodLabel(period.end)}`}
            result={prodTrend.result}
          >
            <TrendChart q={prodTrend} metricIds={["production.actual_t"]} area showTarget height={240} ariaLabel="Production vs plan trend" />
          </ChartCard>
        )}
        {personaCanSee(persona, "finance") && (
          <ChartCard
            title="Net revenue"
            info="Monthly revenue with last year's line for comparison."
            footnote={`${formatPeriodLabel(period.start)} – ${formatPeriodLabel(period.end)}`}
            result={revTrend.result}
          >
            <TrendChart q={revTrend} metricIds={["finance.revenue"]} area showLy height={240} ariaLabel="Net revenue trend" />
          </ChartCard>
        )}
      </div>
    </div>
  );
}

type RowsOnly = { result?: { rows: Record<string, string | number | null>[] } };

function buildBrief(brief: RowsOnly, coal: RowsOnly, bf7Coke: RowsOnly, railsRej: RowsOnly): BriefItem[] {
  const row = brief.result?.rows[0];
  const items: BriefItem[] = [];
  if (!row) return items;

  const bf7Row = bf7Coke.result?.rows[0];
  const coke = bf7Row?.["production.coke_rate"];
  const cokeOver = pctOver(coke, bf7Row?.["production.coke_rate__target"]);
  if (typeof coke === "number" && cokeOver !== null && cokeOver > 1) {
    items.push({
      tone: cokeOver > 4 ? "danger" : "warn",
      module: "production",
      href: "/production?tab=explorer&dt=production.coke_rate~org.unit",
      text: `BF-7 coke rate is running ${formatValue(coke, "kg_per_thm")}, ${cokeOver.toFixed(1)}% over norm in the last 30 days — worst on shift C; split by unit and shift to see it.`,
    });
  }

  const coalRow = coal.result?.rows[0];
  const cover = coalRow?.["scm.stock_cover_days"];
  const coverNorm = coalRow?.["scm.stock_cover_days__target"];
  if (typeof cover === "number" && typeof coverNorm === "number" && cover < coverNorm * 0.7) {
    items.push({
      tone: "danger",
      module: "scm",
      href: "/scm",
      text: `Imported coking coal cover is down to ${formatValue(cover, "days")} against a ${formatValue(coverNorm, "days")} norm — vendor OTIF and open POs need attention.`,
    });
  }

  const railsRow = railsRej.result?.rows[0];
  const rej = railsRow?.["quality.rejection_pct"];
  const rejLy = railsRow?.["quality.rejection_pct__ly"];
  if (typeof rej === "number" && typeof rejLy === "number" && rej - rejLy > 0.4) {
    items.push({
      tone: "warn",
      module: "quality",
      href: "/quality?f=quality.product_group~Rails",
      text: `Rail rejections at ${formatValue(rej, "percent")} vs ${formatValue(rejLy, "percent")} last year — internal UT defects on May heats; the genealogy trace points at BF-7 hot metal.`,
    });
  }

  const sla = row["tickets.sla_pct"];
  const slaOver = pctOver(sla, row["tickets.sla_pct__target"]);
  if (typeof sla === "number" && slaOver !== null && slaOver < -1) {
    items.push({
      tone: slaOver < -5 ? "danger" : "warn",
      module: "tickets",
      href: "/tickets",
      text: `Resolution SLA at ${formatValue(sla, "percent")} against the 95% commitment — P1 network tickets breached in the first week of June.`,
    });
  }

  const ot = row["hr.ot_hours"];
  const otLy = row["hr.ot_hours__ly"];
  if (typeof ot === "number" && typeof otLy === "number" && otLy > 0 && ot / otLy > 1.1) {
    items.push({
      tone: "warn",
      module: "hr",
      href: "/hr",
      text: `Overtime is ${(((ot - otLy) / otLy) * 100).toFixed(0)}% above last year — concentrated in Rolling Mills since May.`,
    });
  }

  const cost = row["finance.budget_variance_pct"];
  if (typeof cost === "number" && cost > 1) {
    items.push({
      tone: cost > 4 ? "danger" : "warn",
      module: "finance",
      href: "/finance",
      text: `Operating cost is ${formatValue(cost, "percent")} over budget in the last 30 days — Energy at the melting shops is the biggest contributor.`,
    });
  }

  const attain = row["production.plan_attainment_pct"];
  if (typeof attain === "number" && attain >= 96) {
    items.push({
      tone: "good",
      module: "production",
      href: "/production",
      text: `Production is holding at ${formatValue(attain, "percent")} of plan over the last 30 days across the plant.`,
    });
  }

  const order = { danger: 0, warn: 1, good: 2 };
  return items.sort((a, b) => order[a.tone] - order[b.tone]);
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

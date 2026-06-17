/**
 * Module UI config (iron rule 3: module = config). The shared template renders
 * Overview / Explorer / Records purely from these blocks + the semantic catalog.
 */
import type { ModuleId } from "./types";

export interface ChartBlock {
  kind: "trend" | "bar" | "pareto" | "heatmap" | "scatter" | "waterfall";
  title: string;
  info: string;
  metrics: string[];
  dimensions?: string[];
  /** trend */
  area?: boolean;
  showTarget?: boolean;
  showLy?: boolean;
  /** bar */
  horizontal?: boolean;
  maxBars?: number;
  /** heatmap */
  xDim?: string;
  yDim?: string;
  /** scatter */
  xMetric?: string;
  yMetric?: string;
  sizeMetric?: string;
  /** named client-side builder for derived charts (waterfall) */
  builder?: "finance_pnl";
  /** click an element → add this dimension as a page filter */
  clickFilterDim?: string;
  /** grid columns spanned (of 2) */
  span?: 1 | 2;
  height?: number;
}

export interface ModuleUiConfig {
  charts: ChartBlock[];
  /** default metric for the decomposition tree */
  explorerMetric: string;
  /** dimensions offered as splits in the explorer (order = suggested path) */
  explorerDims: string[];
  /** default records view id (module-scoped) */
  recordsDefault: string;
}

export const moduleUi: Partial<Record<ModuleId, ModuleUiConfig>> = {
  sales: {
    charts: [
      {
        kind: "trend",
        title: "Net sales vs plan",
        info: "Net billed value with the dashed plan line and last year overlaid. Tooltip shows variance vs plan.",
        metrics: ["sales.net_revenue"],
        area: true,
        showTarget: true,
        showLy: true,
        span: 2,
        height: 260,
      },
      {
        kind: "bar",
        title: "Net sales by region",
        info: "Net sales by region for the period. East has run below plan since April — click a bar to focus the page.",
        metrics: ["sales.net_revenue"],
        dimensions: ["sales.region"],
        clickFilterDim: "sales.region",
        horizontal: true,
        span: 1,
      },
      {
        kind: "pareto",
        title: "Net sales by customer",
        info: "Customer concentration with cumulative share — the 80/20 of the order book. Click a customer to filter.",
        metrics: ["sales.net_revenue"],
        dimensions: ["sales.customer"],
        clickFilterDim: "sales.customer",
        span: 1,
      },
      {
        kind: "trend",
        title: "OTIF delivery",
        info: "On-time-in-full share vs the 95% target. Rails dipped in May–Jun on the downstream quality issue.",
        metrics: ["sales.otif_pct"],
        showTarget: true,
        span: 1,
      },
      {
        kind: "trend",
        title: "Returns",
        info: "Returned value as a share of invoiced value vs norm. The May–Jun spike traces to rail UT rejections.",
        metrics: ["sales.return_pct"],
        showTarget: true,
        span: 1,
      },
      {
        kind: "bar",
        title: "Realization by product group",
        info: "Average selling price per tonne by product group. Export-heavy lines realise less. Click to filter.",
        metrics: ["sales.asp"],
        dimensions: ["sales.product_group"],
        clickFilterDim: "sales.product_group",
        span: 2,
        height: 240,
      },
    ],
    explorerMetric: "sales.net_revenue",
    explorerDims: ["sales.region", "sales.channel", "sales.product_group", "sales.customer"],
    recordsDefault: "sales.billing",
  },
  finance: {
    charts: [
      {
        kind: "waterfall",
        title: "P&L bridge — revenue to EBIT",
        info: "Booked revenue less each cost head for the selected period. Blue totals are computed: EBITDA, then EBIT after depreciation. Sums reconcile exactly with the GL line items.",
        metrics: ["finance.amount"],
        dimensions: ["finance.category"],
        builder: "finance_pnl",
        span: 2,
        height: 330,
      },
      {
        kind: "heatmap",
        title: "Cost vs budget — department × category",
        info: "Variance against budget across departments and cost heads. Darker = further over budget. Click a row to filter the page to that department.",
        metrics: ["finance.budget_variance_pct"],
        dimensions: ["finance.category", "finance.department"],
        xDim: "finance.category",
        yDim: "finance.department",
        clickFilterDim: "finance.department",
        span: 2,
        height: 300,
      },
      {
        kind: "trend",
        title: "Cost vs budget",
        info: "Operating cost variance against budget over time. Positive means over budget; the dashed line is the zero mark.",
        metrics: ["finance.budget_variance_pct"],
        showTarget: true,
        span: 1,
      },
      {
        kind: "trend",
        title: "Receivable days (DSO)",
        info: "Days sales outstanding vs the 45-day norm.",
        metrics: ["finance.dso"],
        showTarget: true,
        span: 1,
      },
      {
        kind: "trend",
        title: "Cash position",
        info: "End-of-day cash and equivalents, period average per point.",
        metrics: ["finance.cash"],
        area: true,
        span: 2,
        height: 240,
      },
    ],
    explorerMetric: "finance.total_cost",
    explorerDims: ["finance.category", "finance.department", "finance.cost_center"],
    recordsDefault: "finance.gl_lines",
  },

  scm: {
    charts: [
      {
        kind: "trend",
        title: "Stock cover — raw materials",
        info: "Days of consumption covered by current stock vs norm, averaged over the filtered materials. Filter to a single material for its exact line.",
        metrics: ["scm.stock_cover_days"],
        area: true,
        showTarget: true,
        span: 1,
      },
      {
        kind: "bar",
        title: "Stock cover by material",
        info: "Current-period average cover per material. Click a bar to focus the page — coking coal is the one to watch.",
        metrics: ["scm.stock_cover_days"],
        dimensions: ["scm.material"],
        clickFilterDim: "scm.material",
        horizontal: true,
        span: 1,
      },
      {
        kind: "scatter",
        title: "Vendor performance",
        info: "OTIF vs PO cycle time; bubble size = order value. Bottom-right is the danger corner — slow and unreliable. Click a vendor to filter.",
        metrics: ["scm.vendor_otif_pct", "scm.po_cycle_days", "scm.po_value"],
        dimensions: ["scm.vendor"],
        xMetric: "scm.po_cycle_days",
        yMetric: "scm.vendor_otif_pct",
        sizeMetric: "scm.po_value",
        clickFilterDim: "scm.vendor",
        span: 1,
        height: 320,
      },
      {
        kind: "pareto",
        title: "Procurement spend by material group",
        info: "PO value by material group with cumulative share.",
        metrics: ["scm.po_value"],
        dimensions: ["scm.material_group"],
        clickFilterDim: "scm.material_group",
        span: 1,
        height: 320,
      },
    ],
    explorerMetric: "scm.po_value",
    explorerDims: ["scm.material_group", "scm.material", "scm.vendor"],
    recordsDefault: "scm.po_items",
  },

  hr: {
    charts: [
      {
        kind: "trend",
        title: "Absenteeism",
        info: "Unplanned absence as a share of rostered attendance, vs the 8% norm.",
        metrics: ["hr.absenteeism_pct"],
        area: true,
        showTarget: true,
        span: 1,
      },
      {
        kind: "trend",
        title: "Shift coverage",
        info: "Manned positions as a share of required shift positions, vs the 95% target.",
        metrics: ["hr.shift_coverage_pct"],
        showTarget: true,
        span: 1,
      },
      {
        kind: "bar",
        title: "Overtime by department",
        info: "OT hours by department — Rolling Mills has been running hot since May. Click to filter.",
        metrics: ["hr.ot_hours"],
        dimensions: ["hr.department"],
        clickFilterDim: "hr.department",
        horizontal: true,
        span: 1,
        height: 320,
      },
      {
        kind: "trend",
        title: "Overtime trend",
        info: "Total OT hours over time for the filtered scope.",
        metrics: ["hr.ot_hours"],
        area: true,
        span: 1,
        height: 320,
      },
      {
        kind: "bar",
        title: "Safety events by type",
        info: "Near-misses, first-aid cases and LTIs in the period. Every event drills to its record.",
        metrics: ["hr.safety_events"],
        dimensions: ["hr.safety_type"],
        clickFilterDim: "hr.safety_type",
        span: 2,
        height: 240,
      },
    ],
    explorerMetric: "hr.ot_hours",
    explorerDims: ["hr.department", "hr.safety_type"],
    recordsDefault: "hr.safety_events",
  },

  tickets: {
    charts: [
      {
        kind: "trend",
        title: "Resolution SLA",
        info: "Share of resolved tickets that met their SLA, vs the 95% commitment. Watch the first week of June.",
        metrics: ["tickets.sla_pct"],
        area: true,
        showTarget: true,
        span: 1,
      },
      {
        kind: "trend",
        title: "Intake vs resolution",
        info: "Tickets raised and tickets resolved — the gap is the backlog forming or draining.",
        metrics: ["tickets.opened", "tickets.resolved"],
        span: 1,
      },
      {
        kind: "bar",
        title: "SLA by priority",
        info: "SLA attainment split by priority — P1 is where breaches hurt. Click to filter.",
        metrics: ["tickets.sla_pct"],
        dimensions: ["tickets.priority"],
        clickFilterDim: "tickets.priority",
        span: 1,
      },
      {
        kind: "pareto",
        title: "Tickets by category",
        info: "Intake by category with cumulative share. Click a category to focus the page.",
        metrics: ["tickets.opened"],
        dimensions: ["tickets.category"],
        clickFilterDim: "tickets.category",
        span: 1,
      },
      {
        kind: "bar",
        title: "Open backlog by team",
        info: "Average end-of-day open tickets per resolver team.",
        metrics: ["tickets.open_avg"],
        dimensions: ["tickets.team"],
        clickFilterDim: "tickets.team",
        horizontal: true,
        span: 1,
        height: 280,
      },
      {
        kind: "trend",
        title: "MTTR",
        info: "Mean hours to resolution vs the 24h target.",
        metrics: ["tickets.mttr_hours"],
        showTarget: true,
        span: 1,
        height: 280,
      },
    ],
    explorerMetric: "tickets.opened",
    explorerDims: ["tickets.priority", "tickets.category", "tickets.team"],
    recordsDefault: "tickets.tickets",
  },

  production: {
    charts: [
      {
        kind: "trend",
        title: "Production vs plan",
        info: "Actual tonnage with the dashed plan line. Tooltip shows variance vs plan.",
        metrics: ["production.actual_t"],
        area: true,
        showTarget: true,
        span: 1,
      },
      {
        kind: "pareto",
        title: "Delay Pareto",
        info: "Delay minutes by cause with cumulative share — the 80/20 of lost time. Click a bar to filter the page.",
        metrics: ["production.delay_cause_min"],
        dimensions: ["production.delay_cause"],
        clickFilterDim: "production.delay_cause",
        span: 1,
      },
      {
        kind: "trend",
        title: "Coke rate",
        info: "Blast-furnace coke consumption per tonne of hot metal vs norm. Lower is better.",
        metrics: ["production.coke_rate"],
        showTarget: true,
        span: 1,
      },
      {
        kind: "trend",
        title: "Specific energy",
        info: "Energy per tonne of crude steel vs norm. Lower is better.",
        metrics: ["production.spec_energy"],
        showTarget: true,
        span: 1,
      },
      {
        kind: "heatmap",
        title: "Plan attainment — unit × shift",
        info: "Attainment heat across every unit and shift. Click a cell to filter the page to that unit.",
        metrics: ["production.plan_attainment_pct"],
        dimensions: ["org.unit", "production.shift"],
        xDim: "production.shift",
        yDim: "org.unit",
        clickFilterDim: "org.unit",
        span: 2,
        height: 380,
      },
    ],
    explorerMetric: "production.actual_t",
    explorerDims: ["org.shop", "org.unit", "production.shift"],
    recordsDefault: "production.production_orders",
  },

  quality: {
    charts: [
      {
        kind: "trend",
        title: "First-pass yield",
        info: "Share of inspected tonnage cleared without rework, diversion or rejection, vs target.",
        metrics: ["quality.fpy_pct"],
        area: true,
        showTarget: true,
        span: 1,
      },
      {
        kind: "pareto",
        title: "Rejection Pareto — by defect",
        info: "Rejected tonnage by defect type with cumulative share. Click a defect to filter the page.",
        metrics: ["quality.rejected_t"],
        dimensions: ["quality.defect"],
        clickFilterDim: "quality.defect",
        span: 1,
      },
      {
        kind: "bar",
        title: "Rejection rate by product",
        info: "Rejection percentage across product groups. Click to focus a product line.",
        metrics: ["quality.rejection_pct"],
        dimensions: ["quality.product_group"],
        clickFilterDim: "quality.product_group",
        span: 1,
      },
      {
        kind: "trend",
        title: "Chemistry conformance",
        info: "Ladle analyses within specification across C, Mn, S, P, Si — vs target.",
        metrics: ["quality.chem_conformance_pct"],
        showTarget: true,
        span: 1,
      },
      {
        kind: "bar",
        title: "Customer complaints",
        info: "Complaints registered by customer for the selected period.",
        metrics: ["quality.complaints"],
        dimensions: ["quality.customer"],
        clickFilterDim: "quality.customer",
        horizontal: true,
        span: 2,
        height: 260,
      },
    ],
    explorerMetric: "quality.rejected_t",
    explorerDims: ["quality.product_group", "quality.grade", "quality.defect", "org.unit"],
    recordsDefault: "quality.inspections",
  },
};

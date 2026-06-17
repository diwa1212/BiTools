/**
 * Offline AI (AI_MOCK=1 or no key/network): intent-routed answers that still run REAL
 * semantic queries — the demo works end-to-end without OpenRouter, and the response
 * shape is identical to live mode.
 */
import { runSemanticQuery } from "@/lib/run-query";
import { explainChange } from "@/lib/insights/explain-change";
import { formatValue, type FormatKind } from "@/lib/format";
import type { QueryResult, QuerySpec } from "@/semantics/types";

export interface AskResponse {
  text: string;
  querySpecs: QuerySpec[];
  chartResult: QueryResult | null;
  mode: "live" | "mock";
  toolNames: string[];
  /** when mode is "mock" because live AI failed, why it failed (shown to the user, not just logged) */
  degradedReason?: string;
  /** chart kind for the answer visual */
  chart?: "trend" | "bar" | "pareto";
}

function last30(anchor: string): { start: string; end: string } {
  const d = new Date(`${anchor}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 29);
  return { start: d.toISOString().slice(0, 10), end: anchor };
}

function monthsBack(anchor: string, n: number): { start: string; end: string } {
  const [y, m] = anchor.split("-").map(Number);
  const total = (y ?? 2026) * 12 + (m ?? 1) - 1 - n;
  return { start: `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}-01`, end: anchor };
}

async function answer(spec: QuerySpec, text: (r: QueryResult) => string): Promise<AskResponse> {
  const result = await runSemanticQuery(spec);
  const chart: "trend" | "bar" | "pareto" | undefined = spec.grain ? "trend" : spec.dimensions?.length ? "bar" : undefined;
  return { text: text(result), querySpecs: [result.querySpec], chartResult: result, mode: "mock", toolNames: ["query_metrics"], chart };
}

const v = (r: QueryResult, id: string, fmt: FormatKind) =>
  formatValue((r.rows.at(-1)?.[id] as number | null) ?? null, fmt);

export async function mockAsk(question: string, anchor: string): Promise<AskResponse> {
  const q = question.toLowerCase();
  const p30 = last30(anchor);

  if (/why.*(coke|fuel)|((coke|fuel).*(up|high|over|increase))/.test(q)) {
    const res = await explainChange({
      metricId: "production.coke_rate",
      periodA: { start: "2026-05-16", end: "2026-05-31" },
      periodB: { start: "2026-05-01", end: "2026-05-15" },
    });
    const top = res.byDimension[0];
    const lead = top?.members[0];
    return {
      text: `Coke rate moved from ${formatValue(res.totalB, "kg_per_thm")} to ${formatValue(res.totalA, "kg_per_thm")} (+${res.deltaPct?.toFixed(1)}%) in the second half of May. The contribution analysis points squarely at ${lead?.label ?? "BF-7"} — its own rate jumped ${formatValue(Math.abs(lead?.delta ?? 0), "kg_per_thm")} (${formatValue(lead?.b ?? null, "kg_per_thm")} → ${formatValue(lead?.a ?? null, "kg_per_thm")}), the largest move of any furnace and worst on shift C. Coal-blend moisture in the same window lines up.`,
      querySpecs: [
        { metrics: ["production.coke_rate"], period: res.periodA },
        { metrics: ["production.coke_rate"], period: res.periodB },
      ],
      chartResult: null,
      mode: "mock",
      toolNames: ["explain_change"],
    };
  }
  if (/coke|fuel rate/.test(q)) {
    return answer(
      { metrics: ["production.coke_rate"], dimensions: ["org.unit"], filters: [{ dimension: "org.shop", op: "eq", values: ["SH_IRON"] }], period: p30, compare: "target", sort: { by: "production.coke_rate", dir: "desc" } },
      (r) => {
        const worst = r.rows[0];
        return `Across the blast furnaces over the last 30 days, ${worst?.["org.unit"]} runs the highest coke rate at ${formatValue(worst?.["production.coke_rate"] as number, "kg_per_thm")} against the 435 norm. BF-8 (Mahamaya) stays the most efficient. The May 16–31 window is what pushed BF-7 over — ask "why is coke rate up" for the breakdown.`;
      },
    );
  }
  if (/why.*(cost|budget)|((cost|energy).*(over|overrun|up))/.test(q)) {
    const res = await explainChange({
      metricId: "finance.total_cost",
      periodA: { start: "2026-05-01", end: "2026-05-31" },
      periodB: { start: "2026-04-01", end: "2026-04-30" },
    });
    const top = res.byDimension[0];
    const m0 = top?.members[0];
    return {
      text: `Operating cost rose ${formatValue(Math.abs(res.delta), "currency_inr")} month-on-month (+${res.deltaPct?.toFixed(1)}%). By ${top?.dimLabel.toLowerCase()}, the biggest mover is ${m0?.label} (${formatValue(m0?.delta ?? 0, "currency_inr")}, ${Math.abs(m0?.sharePct ?? 0).toFixed(0)}% of the change) — the Energy overrun at the melting shops and Power & Utilities. GL line items carry the documents.`,
      querySpecs: [
        { metrics: ["finance.total_cost"], period: res.periodA },
        { metrics: ["finance.total_cost"], period: res.periodB },
      ],
      chartResult: null,
      mode: "mock",
      toolNames: ["explain_change"],
    };
  }
  if (/sla|ticket|breach/.test(q)) {
    return answer(
      { metrics: ["tickets.sla_pct"], dimensions: ["tickets.priority"], period: p30, compare: "target", sort: { by: "tickets.priority", dir: "asc" } },
      (r) => {
        const p1 = r.rows.find((x) => x["tickets.priority"] === "P1");
        return `Resolution SLA over the last 30 days sits below the 95% commitment, and priority P1 is the sore spot at ${formatValue((p1?.["tickets.sla_pct"] as number) ?? null, "percent")} — the network-category breaches in the first week of June. P3/P4 remain healthy.`;
      },
    );
  }
  if (/coal|stock|cover/.test(q)) {
    return answer(
      { metrics: ["scm.stock_cover_days"], filters: [{ dimension: "scm.material", op: "eq", values: ["RM-COKCOAL"] }], period: p30, grain: "day", compare: "target" },
      (r) => `Imported coking coal cover has slid from ~11.5 days to ${v(r, "scm.stock_cover_days", "days")} against a 12-day norm — the decline starts May 20 and hasn't recovered. Jharia Coal Traders' OTIF collapse (50% FYTD) is the supply-side driver; open POs run a 35-day cycle.`,
    );
  }
  if (/rail|reject|defect|quality/.test(q)) {
    return answer(
      { metrics: ["quality.rejection_pct"], filters: [{ dimension: "quality.product_group", op: "eq", values: ["Rails"] }], period: monthsBack(anchor, 5), grain: "month", compare: "ly" },
      (r) => `Rail rejections climbed to ${v(r, "quality.rejection_pct", "percent")} — internal UT defects dominate, concentrated in heats cast from BF-7 hot metal during the May coke-rate excursion. The genealogy trace (heat → chemistry → mill order) carries the evidence trail.`,
    );
  }
  // ── Sales (SD) intents — must precede the generic revenue matcher ──
  if (/which region|region.*(below|under|plan|soft|weak)|by region/.test(q)) {
    return answer(
      { metrics: ["sales.net_revenue"], dimensions: ["sales.region"], period: p30, compare: "target", sort: { by: "sales.net_revenue", dir: "asc" } },
      (r) => {
        const worst = r.rows[0];
        return `Across regions over the last 30 days, ${worst?.["sales.region"]} is the softest at ${formatValue(worst?.["sales.net_revenue"] as number, "currency_inr")} and has run below plan since April. West and North hold up — East is the one to watch.`;
      },
    );
  }
  if (/return/.test(q)) {
    return answer(
      { metrics: ["sales.return_pct"], filters: [{ dimension: "sales.product_group", op: "eq", values: ["Rails"] }], period: monthsBack(anchor, 4), grain: "month", compare: "target" },
      (r) => `Returns on Rails have climbed to ${v(r, "sales.return_pct", "percent")} against the ~1.5% norm — the May–Jun spike traces straight to the rail UT rejections on BF-7 heats. Other product groups stay within norm.`,
    );
  }
  if (/customer|account|top.*(sales|revenue|buyer)/.test(q)) {
    return answer(
      { metrics: ["sales.net_revenue"], dimensions: ["sales.customer"], period: p30, compare: "target", sort: { by: "sales.net_revenue", dir: "desc" } },
      (r) => {
        const top = r.rows[0];
        return `By net sales over the last 30 days, ${top?.["sales.customer"]} leads at ${formatValue(top?.["sales.net_revenue"] as number, "currency_inr")}. Railways and the infrastructure accounts dominate the order book — every billing document is in the records.`;
      },
    );
  }
  if (/otif|on.?time|delivery|fulfil/.test(q)) {
    return answer(
      { metrics: ["sales.otif_pct"], period: monthsBack(anchor, 4), grain: "month", compare: "target" },
      (r) => `OTIF is at ${v(r, "sales.otif_pct", "percent")} against the 95% target — Rails dragged it down in May–Jun on the quality hold, and export lanes dip during monsoon. Domestic government orders ship clean.`,
    );
  }
  if (/net sales|order intake/.test(q)) {
    return answer(
      { metrics: ["sales.net_revenue"], period: monthsBack(anchor, 11), grain: "month", compare: "both" },
      (r) => `Net sales are at ${v(r, "sales.net_revenue", "currency_inr")} this month, plotted against plan with last year overlaid below. The FY-end March push is the usual seasonal spike.`,
    );
  }
  if (/revenue|sales|turnover/.test(q)) {
    return answer(
      { metrics: ["finance.revenue"], period: monthsBack(anchor, 11), grain: "month", compare: "ly" },
      (r) => `Net revenue is running ${v(r, "finance.revenue", "currency_inr")} for the current month so far, tracking ~4–6% above last year on FY26 price revisions. The monthly line below shows the trend with last year overlaid.`,
    );
  }
  if (/production|output|tonnage|plan/.test(q)) {
    return answer(
      { metrics: ["production.actual_t"], period: monthsBack(anchor, 11), grain: "month", compare: "target" },
      (r) => `Plant production is at ${v(r, "production.actual_t", "tonnes")} this month against plan, holding ~97% attainment overall. March's FY-end push and the April 22 power dip are both visible in the trend.`,
    );
  }
  return answer(
    { metrics: ["production.actual_t", "finance.revenue", "quality.fpy_pct", "tickets.sla_pct"], period: p30, compare: "target" },
    () =>
      `Here's the 30-day plant snapshot across production, revenue, yield and service levels. Try asking: "why is coke rate up", "which vendor is delaying coal", "why are costs over budget", or "SLA by priority".`,
  );
}

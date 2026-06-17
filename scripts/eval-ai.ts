/**
 * AI eval harness — measures whether the model picks the right metric / dimension / tool.
 * Hits the running app's /api/ai/ask (real prompt + model + governed query layer), so there
 * are no import/alias concerns. Start the app (or point at the deployed URL) then run:
 *
 *   EVAL_BASE_URL=http://localhost:3000 pnpm eval:ai
 *   EVAL_BASE_URL=https://elitia-bi.vercel.app pnpm eval:ai
 */

interface Case {
  q: string;
  metric: string; // metric id that should appear in the executed query specs
  dim?: string; // optional dimension id
  tool?: string; // optional expected tool name
}

const CASES: Case[] = [
  // Sales (SD)
  { q: "What were net sales last month?", metric: "sales.net_revenue" },
  { q: "Which region is below plan?", metric: "sales.net_revenue", dim: "sales.region" },
  { q: "Top customers by net sales", metric: "sales.net_revenue", dim: "sales.customer" },
  { q: "Why are returns up on rails?", metric: "sales.return_pct" },
  { q: "OTIF delivery trend", metric: "sales.otif_pct" },
  { q: "Sales volume vs plan this month", metric: "sales.volume_t" },
  // Finance (FI/CO)
  { q: "Net revenue this year", metric: "finance.revenue" },
  { q: "Why are costs over budget?", metric: "finance.total_cost", tool: "explain_change" },
  { q: "Cost vs budget by department", metric: "finance.budget_variance_pct", dim: "finance.department" },
  { q: "What is our receivable days (DSO)?", metric: "finance.dso" },
  { q: "Cash position trend", metric: "finance.cash" },
  // Production (PP)
  { q: "Why is coke rate up?", metric: "production.coke_rate", tool: "explain_change" },
  { q: "Coke rate by furnace", metric: "production.coke_rate", dim: "org.unit" },
  { q: "Production vs plan this month", metric: "production.actual_t" },
  { q: "Specific energy trend", metric: "production.spec_energy" },
  { q: "OEE by unit", metric: "production.oee_pct", dim: "org.unit" },
  // SCM (MM)
  { q: "How many days of coal stock do we have?", metric: "scm.stock_cover_days" },
  { q: "Which vendor is delaying coal?", metric: "scm.vendor_otif_pct" },
  { q: "Procurement spend by material group", metric: "scm.po_value", dim: "scm.material_group" },
  // Quality (QM)
  { q: "Rail rejection rate", metric: "quality.rejection_pct" },
  { q: "First pass yield trend", metric: "quality.fpy_pct" },
  { q: "Rejections by defect", metric: "quality.rejected_t", dim: "quality.defect" },
  // HR
  { q: "Overtime by department", metric: "hr.ot_hours", dim: "hr.department" },
  { q: "Absenteeism trend", metric: "hr.absenteeism_pct" },
  { q: "Safety events by type", metric: "hr.safety_events", dim: "hr.safety_type" },
  // Ticketing
  { q: "SLA by priority", metric: "tickets.sla_pct", dim: "tickets.priority" },
  { q: "Why did we breach SLA last week?", metric: "tickets.sla_pct" },
  { q: "MTTR trend", metric: "tickets.mttr_hours" },
  { q: "Ticket intake vs resolution", metric: "tickets.opened" },
  { q: "Plant production trend over the last year", metric: "production.actual_t" },
];

interface AskResult {
  querySpecs?: { metrics?: string[]; dimensions?: string[] }[];
  toolNames?: string[];
  mode?: string;
  degradedReason?: string;
  chart?: string;
}

async function ask(base: string, question: string): Promise<AskResult> {
  const res = await fetch(`${base}/api/ai/ask`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ question }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as AskResult;
}

async function main() {
  const base = (process.env.EVAL_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  console.log(`\nElitia AI eval — ${CASES.length} cases against ${base}\n`);

  let metricHits = 0;
  let dimHits = 0;
  let dimTotal = 0;
  let toolHits = 0;
  let toolTotal = 0;
  let mockCount = 0;
  const fails: string[] = [];

  for (const c of CASES) {
    let r: AskResult;
    try {
      r = await ask(base, c.q);
    } catch (e) {
      fails.push(`${c.q}  ->  request failed: ${(e as Error).message}`);
      console.log(`  ✗  ${c.q}  (request failed)`);
      continue;
    }
    if (r.mode === "mock") mockCount++;
    const metrics = (r.querySpecs ?? []).flatMap((s) => s.metrics ?? []);
    const dims = (r.querySpecs ?? []).flatMap((s) => s.dimensions ?? []);
    const tools = r.toolNames ?? [];

    const metricOk = metrics.includes(c.metric);
    const dimOk = c.dim ? dims.includes(c.dim) : true;
    const toolOk = c.tool ? tools.includes(c.tool) : true;
    if (metricOk) metricHits++;
    if (c.dim) {
      dimTotal++;
      if (dimOk) dimHits++;
    }
    if (c.tool) {
      toolTotal++;
      if (toolOk) toolHits++;
    }

    const pass = metricOk && dimOk && toolOk;
    const flag = r.mode === "mock" ? " [mock]" : "";
    console.log(`  ${pass ? "✓" : "✗"}  ${c.q}${flag}`);
    if (!pass) {
      fails.push(
        `${c.q}\n      expected metric=${c.metric}${c.dim ? ` dim=${c.dim}` : ""}${c.tool ? ` tool=${c.tool}` : ""}\n      got      metrics=[${metrics.join(", ")}] dims=[${dims.join(", ")}] tools=[${tools.join(", ")}]`,
    );
    }
  }

  const pct = (n: number, d: number) => (d ? ((n / d) * 100).toFixed(0) : "—");
  console.log("\n────────────────────────────────────────");
  console.log(`Metric accuracy : ${metricHits}/${CASES.length}  (${pct(metricHits, CASES.length)}%)`);
  console.log(`Dimension acc.  : ${dimHits}/${dimTotal}  (${pct(dimHits, dimTotal)}%)`);
  console.log(`Tool accuracy   : ${toolHits}/${toolTotal}  (${pct(toolHits, toolTotal)}%)`);
  if (mockCount) console.log(`⚠  ${mockCount} answers came back in MOCK mode (live AI unavailable — check AI_API_KEY).`);
  if (fails.length) {
    console.log(`\nMisses (${fails.length}):`);
    for (const f of fails) console.log(`  • ${f}`);
  }
  console.log("");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

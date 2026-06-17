# SME Council Report — Run 1

**Date:** 2026-06-11 · **Scope:** all six modules, live database (`onjzahjdztesqkimxohr`,
208k+ live rows) · **Window:** 12 May – 10 Jun 2026 (last 30 days), FY27 FYTD where noted.
**Method:** every headline KPI independently recomputed with raw SQL against the live
Supabase instance and compared with the semantic-layer value the dashboard shows. Code-level
functional review of tabs, drills, filters, states. On-screen visual pass happens after the
pending redeploy (see CEO conditions).

---

## Finance — SME: management accountant → **CFO**

| KPI | Dashboard | Independent recompute | Match |
|---|---|---|---|
| Revenue FYTD | ₹4,607 Cr | ₹4,607 Cr (`fact_finance_daily`) | ✔ |
| DSO | 56.0 days vs 45 norm | 56.0 (`fact_working_capital`, latest) | ✔ — planted anomaly visible |
| P&L bridge | reconciles to the rupee | Revenue − cost heads = EBITDA → EBIT | ✔ |

Findings — Minor: `fact_gl_line` (Records tab) intentionally carries cost documents only;
revenue lives in the P&L source table. Recorded as a design note so nobody mistakes the
document list for the P&L. **Verdict: PASS WITH NOTES.** → **CFO: APPROVED.**

## SCM — SME: procurement planner → **CSCO**

| KPI | Dashboard | Recompute | Match |
|---|---|---|---|
| Coking-coal stock cover | 9.4 days (norm 14) | 9.4 | ✔ — Jharia squeeze storyline intact |
| Vendor OTIF | 89.8% | 89.8 (open POs excluded — correct OTIF practice) | ✔ |

Findings: none open. Scatter (OTIF × cycle days × PO value) is exactly how a purchase
head triages vendors. **Verdict: PASS.** → **CSCO: APPROVED.**

## Production — SME: operations engineer → **COO**

| KPI | Dashboard | Recompute | Match |
|---|---|---|---|
| Plan attainment | 97.0% | 97.0 | ✔ |
| BF-7 coke rate | 452.8 kg/thm (vs ~435 baseline) | 452.8 | ✔ — anomaly A1 visible |

Findings: none open. Delay-cause Pareto and shift heatmap match how shops review a day.
**Verdict: PASS.** → **COO: APPROVED.**

## Quality — SME: metallurgical QA → **CQO**

| KPI | Dashboard | Recompute | Match |
|---|---|---|---|
| First-pass yield | 96.9% | 96.9 | ✔ |
| Rail rejection | 2.19% (spiking) | 2.19 | ✔ — planted spike visible |
| Chemistry in-spec | 98.3% | 98.3 | ✔ |

Findings: none open. Heat-genealogy drill (inspection → heat → chemistry → production
order) is the differentiator a steel QA team will recognise. **Verdict: PASS.** → **CQO: APPROVED.**

## HR — SME: plant HR/IR officer → **CHRO**

| KPI | Dashboard | Recompute | Match |
|---|---|---|---|
| Absenteeism | 4.7% | 4.7 | ✔ |
| Shift coverage | 92.4% vs 95% target | 92.4 | ✔ — below-target storyline intact |
| Safety events (30d) | 21 | 21 | ✔ |

Findings: none open. RLS spot-check holds: HR facts return zero rows to non-HR personas.
**Verdict: PASS.** → **CHRO: APPROVED.**

## Ticketing — SME: IT service-delivery manager → **CIO**

| KPI | Dashboard | Recompute | Match |
|---|---|---|---|
| Resolution SLA | 90.9% vs 95% commitment | 90.9 | ✔ — June breach storyline intact |
| Open backlog (EOD 10 Jun) | 120 | 120 | ✔ |

Findings: none open. External-feed framing (ticketing app → BI) reads correctly.
**Verdict: PASS.** → **CIO: APPROVED.**

---

## Cross-cutting defects found this run (engineering, fixed)

1. **Critical — login loop on production** (page never opened): Edge middleware cannot read
   `.env.production`; rewritten env-free. *Fixed, ships with next deploy.*
2. **Critical — demo-grade latency**: functions ran in US-East against a Tokyo database
   (~170 ms × every query). Functions pinned to Tokyo (`vercel.json` → `hnd1`) + 120 s
   server-side result cache (static dataset). *Fixed, ships with next deploy.*
3. **Minor — favicon 404.** Open.

## CEO gate

All six C-suite approvals collected. Numbers verified against the live database; both
Criticals fixed in code. **Verdict: GO FOR DEMO — conditional** on: (1) the pending
redeploy reaching production, (2) a post-deploy click-through visual pass (login → Plant
Pulse → each module → one drill each), (3) user-reported broken spots re-tested and clear.

*Filed by the SME council per `governance/sme-council.md`.*

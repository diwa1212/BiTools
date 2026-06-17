# Elitia Business Intelligence — Product Blueprint

Version 1.0 · 2026-06-11 · Demo target: Bhilai Steel Plant (SAIL) · Timeline: ≤1 week · All 6 modules, equal depth · Synthetic SAP-shaped data · Audience: ED/CGM + department heads + IT/ERP

---

## 1. Vision & positioning

For steel-plant leadership who drown in SAP reports, Elitia BI is an AI-powered business intelligence platform that answers "what, why, and what next" in seconds — from plant-level KPIs down to the individual SAP document. Unlike Power BI / SAC, every AI answer is fully traceable (metric, filters, query shown), it works against any data source, and it ships with steel-domain intelligence built in.

Three demo messages:
1. **Depth on demand** — every number drills four levels down to the source document.
2. **AI you can audit** — Ask AI, Explain Change, daily digest; each answer shows its work.
3. **Source-agnostic** — SAP-shaped today, any ERP/files/API tomorrow. Not locked to one vendor.

## 2. Market synthesis (what we adopted)

| From | Feature adopted |
|---|---|
| Power BI | Decomposition tree; NL Q&A |
| Tableau | Viz-in-tooltip; Pulse-style AI digest; Explain Data → our "Explain Change" |
| ThoughtSpot | Ask AI as first-class interface; auto change detection |
| Qlik | Click-anything cross-filtering |
| Looker | Governed semantic layer powering both charts and AI |
| Sigma | "Show underlying records" on every chart |
| SAP SAC | SAP vocabulary (plant/cost center/GL/movement type); planning vs actuals framing |
| Metabase | Zero-training UX |
| 2026 agentic-BI trend | Traceability: AI answers carry lineage |

Deliberately skipped: authoring canvas / self-service report builder (post-demo), pixel-perfect paginated reports, desktop tooling, write-back planning.

## 3. Personas (demo accounts)

| Persona | Login role | Sees |
|---|---|---|
| Executive Director | `executive` | Everything; lands on Plant Pulse |
| GM Finance | `finance_head` | Finance full + cross-module headlines |
| CGM Works | `production_head` | Production + Quality full |
| GM HR | `hr_head` | HR full |
| IT/ERP evaluator | `admin` | Everything + connector/settings pages |

RLS scopes data by role — demo this to the IT crowd (row-level security on Postgres, same model as SAP authorizations).

## 4. Module specifications (equal depth — every module gets the full template)

Every module ships the same anatomy: **Overview** (KPI strip + 4–6 charts) → **Explorer** (decomposition tree on any metric) → **Records** (underlying documents table) → drill-through detail pages → Ask AI scoped to the module → anomaly flags + digest entries.

### 4.1 Finance (FI/CO-shaped)
- KPIs: net revenue, EBITDA %, cost per tonne crude steel, budget variance %, working-capital days (DSO/DPO/DIO), overdue receivables %, cash position
- Charts: P&L waterfall (revenue → EBITDA), cost-per-tonne bridge MoM, cost-center variance heatmap, receivables aging bars, cash-flow trend
- Drill: P&L line → cost-element group → cost center → GL line items (ACDOCA-style: doc no, posting date, user, amount)
- AI moments: "Why is cost per tonne up 4% this month?" → contribution analysis across cost elements; digest flags variance breaches
- Fiscal year Apr–Mar; amounts in ₹ Cr/Lakh (Indian grouping)

### 4.2 SCM / Procurement (MM-shaped)
- KPIs: stock cover days (coking coal, iron ore fines, limestone, dolomite), PO cycle time, vendor OTIF %, inventory value, slow/non-moving spares %, freight cost/t
- Charts: stock-cover trend vs norm bands, procurement funnel (PR→PO→GRN), vendor scatter (OTIF vs price variance, bubble = spend), material-group Pareto, rake receipts trend
- Drill: material group → material → storage location → PO/GRN documents (EKKO/EKPO/MSEG-style)
- AI: "Which vendors put July coal supply at risk?" → OTIF trend + open-PO exposure

### 4.3 Production Planning (PP-shaped)
- KPIs: hot metal, crude steel, saleable steel (t), plan attainment %, coke rate kg/thm, specific energy Gcal/tcs, BF productivity t/m³/day, OEE by mill, delay minutes
- Units modeled: Blast Furnaces (incl. BF-8 Mahamaya), SMS-2/3, Rail & Structural Mill, Universal Rail Mill, Plate Mill, Wire Rod, Merchant Mill
- Charts: plan vs actual area chart, techno-economic trends (coke rate, energy), OEE waterfall (availability × performance × quality), delay Pareto, shift heatmap (unit × shift)
- Drill: plant → shop → unit → shift → production order/heat (AFKO/AFRU-style)
- AI: anomaly on BF-7 coke rate → "Explain this change" → decomposes by shift/coal blend/downtime

### 4.4 Quality Management (QM-shaped)
- KPIs: first-pass yield %, rejection + diversion %, chemistry conformance % (C/Mn/S/P in spec), rail UT rejection %, customer complaints, NCR aging, test-cert TAT
- Charts: yield trend by mill, defect Pareto (surface/dimensional/internal), chemistry control charts (X̄ with spec limits), complaints by customer (Indian Railways prominent), heat-wise conformance
- Drill: product → grade → heat/batch → individual test results (QMEL-style notifications)
- **Genealogy (demo wow):** defect → heat → production order → raw-material lots. Cross-module trace.
- AI: "Top drivers of rail rejections this quarter?"

### 4.5 HR (HCM-shaped)
- KPIs: headcount vs sanctioned, attrition %, absenteeism %, shift coverage %, OT hours & cost, training hrs/employee, LTIFR, days since last LTI
- Charts: headcount waterfall (joins/exits/retirements), grade-band pyramid, OT trend by department, leave/absence heatmap, safety pyramid (near-miss → LTI)
- Drill: department → section → grade band → (anonymized) employee roster
- AI: "Where will retirements hit critical skills in 2 years?"

### 4.6 Ticketing — SLA command center (external-app data)
- Data source: an **external ticketing application** (our ticketing product, in parallel talks with BSP) — ingested via REST pull/webhook into Elitia. For the demo the generator simulates this live feed. This module doubles as proof of non-SAP ingestion.
- KPIs: open tickets, **SLA compliance % (response + resolution, split by P1–P4)**, MTTR, breach count & at-risk-in-next-4h, aging buckets, backlog trend, reopen %, first-contact resolution %
- Charts: SLA attainment trend with target band, intake vs resolution (burndown), category Pareto, team workload vs capacity, **breach-risk list** (tickets sorted by time-to-breach, live countdown), priority mix donut
- Drill: priority/category → team → agent → ticket → full thread timeline (with SLA clock events: paused/resumed/breached)
- AI: **live triage** — paste a ticket, AI assigns category/priority/team with reasoning; thread summarization; similar-tickets; "Why did we breach more this week?"
- Positioning: platform ingests operational systems beyond SAP — and previews the Elitia ticketing product

## 5. Signature UX (the taste layer)

- **Drill stack (4 levels everywhere):** hierarchy drill-down (click bar → next level, breadcrumb trail) → drill-through detail page (right-click/long-press menu) → decomposition tree (split any KPI by any dimension, AI suggests next split) → underlying records (virtualized table, export CSV)
- **Tooltips:** 250ms delay; value + Δ vs target + Δ vs last year + 12-point sparkline + top-3 contributors + actions: "Drill", "Ask AI about this". One tooltip system, every chart.
- **Cross-filtering:** click any chart element → page filters; active filters shown as removable chips in a filter bar
- **Anomaly flags:** subtle pulse dot on KPI cards; click → Explain Change panel (deterministic contribution math, LLM narration)
- **Ask AI sidebar (⌘K):** context-aware (knows module, filters, visible charts); answers = narrative + auto-built chart + "How I computed this" (metric chips, filter chips, generated query spec); suggested follow-ups
- **Daily digest:** Plant Pulse home opens with an AI brief (top 5 movements, each linked to its drill path)
- **Period intelligence:** FY Apr–Mar, MTD/QTD/YTD/FYTD, same-period-last-year; shift granularity (A/B/C/G) in Production
- **Numbers:** Indian formatting (₹ 12.4 Cr, 1,23,456), tonnes/kt/Gcal; tabular numerals on all KPIs

## 6. Information architecture

```
/                      Plant Pulse (exec home: cross-module KPIs + AI brief)
/finance /scm /production /quality /hr /tickets
  ?tab=overview|explorer|records
/[module]/d/[entity]/[id]    drill-through detail pages
/connectors            data-source admin (SAP, CSV, API) — credibility page for IT
/settings              roles, thresholds, digest config
```

Global chrome: left nav (module icons), top bar (plant selector, FY/period picker, global search, Ask AI button, persona avatar). Light + dark themes; demo default light, dark toggle for the wow moment.

## 7. Semantic layer (the backbone)

Typed config in `src/semantics/{module}.ts`:
- **Dimensions** with hierarchies (e.g., `time: year→quarter→month→day→shift`, `org: plant→shop→unit`, `coa: pl_line→cost_element_group→cost_center`)
- **Metrics**: id (`production.coke_rate`), SQL expression over facts, format, unit, good-direction, target ref, synonyms (for AI)
- **Query API**: `POST /api/query { metrics[], dimensions[], filters[], grain, sort, limit }` → Zod-validated → SQL builder → Supabase. Single choke point; every chart and every AI answer goes through it. No component writes SQL.

## 8. Data model (synthetic, SAP-shaped)

Star schema per module + shared dimensions. Daily grain for 24 months (Apr 2024 → May 2026) + sampled document-level rows (~80–120k total — comfortably inside Supabase free 500 MB).

Shared dims: `dim_date` (with FY columns), `dim_org_unit`, `dim_material`, `dim_vendor`, `dim_customer`, `dim_employee` (anonymized), `dim_grade`.

| Module | Fact tables (SAP analog) |
|---|---|
| Finance | `fact_gl_line` (ACDOCA), `fact_ar_open_item` (BSID), monthly `mv_pl` |
| SCM | `fact_po_item` (EKKO/EKPO), `fact_goods_movement` (MSEG), `fact_stock_daily` |
| Production | `fact_production_order` (AFKO), `fact_confirmation` (AFRU), `fact_delay`, `fact_techno_daily` |
| Quality | `fact_inspection` (QMEL-like), `fact_chem_analysis`, `fact_complaint` |
| HR | `fact_attendance_daily`, `fact_headcount_snapshot`, `fact_ot`, `fact_safety_event` |
| Ticketing | `tickets`, `ticket_events` (native app tables) |

Generator: TypeScript scripts with a fixed seed (reproducible), realistic patterns — monsoon coal-moisture bump in coke rate, month-end posting spikes, FY-start budget resets, a deliberate planted anomaly per module so the demo's "Explain Change" moments are guaranteed. `heat_id` threads Production ↔ Quality ↔ SCM lots for the genealogy trace.

## 9. AI architecture

- Provider: OpenRouter. Primary model: a strong free/cheap tier model (configurable via env, e.g. Llama-class for parsing + a stronger model for narratives); all model ids in env, zero code change to swap.
- Pattern: **tool-calling only.** The LLM gets the semantic catalog (metric/dimension ids, descriptions, synonyms) and three tools: `run_semantic_query`, `explain_change(metric, periodA, periodB)`, `get_underlying_records`. The model never emits SQL. The server validates every tool call against the catalog before execution.
- **Explain Change** is deterministic: server computes per-dimension contribution deltas between periods, ranks them; the LLM only narrates ranked facts. Trustworthy by construction.
- Traceability: every AI answer stores + displays the executed query spec ("How I computed this"); AI query log table for the audit story.
- Resilience for demo day: digest pre-generated and cached at seed time; 15s timeout → graceful fallback ("AI is busy — here's the chart"); canned-answer cache for the scripted demo path in case venue internet/API fails.
- Prompt-injection posture: model output treated as data, never executed; tools allowlisted; record values sanitized before inclusion in prompts.

## 10. Tech architecture

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router, TS strict) on Vercel | RSC for fast dashboards, free hosting |
| DB/Auth | Supabase free tier (Postgres + Auth + RLS) | Real RLS story for IT audience |
| Charts | Apache ECharts (canvas) | Performance + rich interaction + custom theme |
| Styling | Tailwind v4 + shadcn/ui + custom tokens | Speed with taste control |
| Tables | TanStack Table + Virtual | 100k-row record drills stay smooth |
| State | URL params (filters/drills) + React Query | Shareable drill states — demo-friendly |
| Validation | Zod everywhere (API + AI tool calls) | One schema language |
| AI | OpenRouter via Vercel AI SDK | Streaming, tool calls, provider-agnostic |

Free-tier cautions: Supabase free pauses after 7 idle days → wake + warm the day before demo; Vercel hobby cold starts → hit key routes pre-demo; keep aggregates in materialized views so every chart query is <100ms.

## 11. Security & governance (demo-credible, production-honest)

Auth (Supabase, per-persona accounts) · RLS on every table · role-gated routes · Zod validation on all inputs · no service-role key client-side · rate-limited AI endpoints · CSP/HSTS headers · AI query audit log · synthetic data only (zero real PII). Full checklist: `docs/standards/security.md`. Production roadmap adds SSO/SAML, on-prem deployment (PSU requirement — say it proactively), backup/DR, VAPT.

## 12. Seven-day build plan

| Day | Deliverable |
|---|---|
| 1 | Repo scaffold, design tokens + theme, app shell/nav, semantic engine + query API, data generator + seeded DB |
| 2 | Chart kit: KPI card, trend, waterfall, Pareto, heatmap, scatter, decomposition tree, records table, tooltip system |
| 3 | Production + Quality modules (incl. genealogy trace) |
| 4 | Finance + SCM modules |
| 5 | HR + Ticketing + Plant Pulse home |
| 6 | Ask AI, Explain Change, digest; council reviews (all 5 gates); fix list |
| 7 | Data polish, demo rehearsal vs script, deploy + warm-up, fallback drill, buffer |

Equal depth is feasible only because modules are config + the shared template. No bespoke pages outside the template this week.

## 13. Demo script (≈18 min, mixed ED/heads/IT room)

1. **Plant Pulse** (2') — AI daily brief; one screen, whole plant. Hook: "every number here is a question you can ask."
2. **Production** (4') — plan vs actual → anomaly dot on BF-7 coke rate → Explain Change → shift-level decomposition → underlying heats. The four-level drill, narrated.
3. **Finance** (3') — cost/t bridge → cost-center heatmap → GL line items; tooltips with sparklines on the way down.
4. **SCM** (2') — coal stock-cover alert → vendor OTIF scatter → open PO exposure.
5. **Quality** (2') — rail UT rejection Pareto → **genealogy trace to the exact heats and coal lots** (the cross-module wow).
6. **HR** (1.5') — shift coverage heatmap + safety pyramid.
7. **Ticketing** (1.5') — paste a live ticket → AI triage with reasoning.
8. **Ask AI free-form** (2') — invite a question from the room. Close on /connectors: "SAP today, anything tomorrow" + production roadmap slide (SSO, on-prem, their data).

Backup plan: local run + seeded DB snapshot on the laptop in case venue internet fails.

## 14. Production roadmap (post-demo pitch)

Phase 1 (4–6 wks): SAP connectivity (BW/ODP or CDS OData extraction; flat-file bridge as fallback), SSO/SAML, RBAC matrix mapped to SAP roles, scheduled email reports. Phase 2: on-prem/private-cloud deploy (Docker/K8s), CDC incremental loads, write-back planning & budgeting, alert subscriptions, Hindi UI. Phase 3: ML forecasting (demand, maintenance), mobile app, embedded analytics for shop-floor displays.

## 15. Risks

| Risk | Mitigation |
|---|---|
| 1-week scope blow-up | Template discipline; cut bespoke features, never cut polish on the template |
| AI latency/outage on stage | Cached digest, canned fallbacks, 15s timeouts, rehearse offline mode |
| Free-tier cold start | Warm-up checklist morning of demo |
| Data looks fake | Seeded realism: seasonality, planted anomalies, real unit names (BF-8, URM), Indian formats |
| "Why not Power BI/SAC?" question | Traceable AI + any-source + price + UX speed; comparison one-pager in `docs/` (post-MVP) |


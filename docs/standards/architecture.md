# Architecture Standard

## Principles

1. **Single semantic choke point.** Charts, tables, AI, exports — all consume `/api/query`. Adding a metric means editing one config file, and it instantly works in charts, drills, tooltips, and Ask AI.
2. **Server-first.** Dashboards render as React Server Components with data fetched server-side; client components only for interactivity (charts, filters, Ask AI). No data fetching in client `useEffect`.
3. **Deterministic core, generative shell.** Math (aggregation, variance, contribution analysis, anomaly scores) is SQL/TS — testable and exact. LLMs only parse intent and narrate results.
4. **Config over code.** Modules, metrics, hierarchies, thresholds, digest rules = typed config. The week's velocity depends on this.
5. **URL is state.** Any screen, any drill depth, any filter combo is a shareable link. (Also makes demo rehearsal scriptable.)
6. **Boring where invisible, excellent where visible.** No clever abstractions in plumbing; spend the budget on interaction polish.
7. **Free-tier aware.** Materialized views for anything aggregated; target <100ms per chart query; no N+1 — one page = max 3 query API calls (batched metrics).

## Data flow

```
ECharts/Table/AI tool → /api/query (Zod) → query-builder (semantic config → SQL) →
Supabase Postgres (RLS as auth'd user) → shaped result {rows, meta, querySpec} →
component | LLM narration. querySpec is returned to power "How I computed this".
```

## ADR log

| # | Decision | Why | Status |
|---|---|---|---|
| 001 | Next.js 15 + Vercel + Supabase + OpenRouter | Free-tier demo constraint; production-credible primitives (Postgres, RLS, SSR) | Accepted |
| 002 | Semantic layer = typed TS config + own SQL builder (not dbt/cube.dev) | 1-week timeline; full control of querySpec traceability; no extra infra | Accepted |
| 003 | Apache ECharts (not Recharts/Chart.js) | Canvas perf on dense series, native brush/drill events, themable to brand | Accepted |
| 004 | Synthetic SAP-shaped data via seeded generator | No real BSP data available; SAP-named structures make ingestion story credible | Accepted |
| 005 | AI via tool-calling against semantic catalog; LLM never emits SQL | Security, traceability, and answer correctness | Accepted |
| 006 | URL-as-state for filters/drills | Shareable, demo-safe, no state-sync bugs | Accepted |
| 007 | Ticketing data modeled as an external-app feed (REST/webhook → `raw_tickets` → facts), simulated by the generator | Proves non-SAP ingestion; supports the parallel Elitia ticketing-product offer to BSP | Accepted |

New significant decisions append a row + a short paragraph below it. Reversals get a new ADR, never edit history.

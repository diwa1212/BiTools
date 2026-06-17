# Data & API Conventions

## Database
- snake_case; prefixes: `dim_`, `fact_`, `mv_` (materialized view), `raw_` (external ingest landing)
- Every table: `id` (uuid or natural SAP-style doc key), `created_at`; facts carry FK ids to dims, never label strings
- SAP-shaped naming where it sells: `fact_gl_line.belnr` (doc no), `fact_po_item.ebeln/ebelp`, `fact_production_order.aufnr`, heat ids `H-XXXXX`
- Genealogy thread: `heat_id` present on production confirmations, quality inspections, and material consumption rows
- External feeds (ticketing): land verbatim in `raw_tickets` / `raw_ticket_events` with `source_id` + `ingested_at`; transform to app tables via idempotent upsert keyed on `source_id`. Re-running ingest is always safe.
- Migrations: sequential, immutable once applied; seed data via `scripts/seed` (fixed seed `ELITIA-BSP-2026`), never by hand

## Semantic ids
- `module.metric_snake` (`production.coke_rate`, `tickets.sla_resolution_pct`); dimensions `module.dim` or shared `time`, `org`
- Every metric declares: `sql`, `format` (currency_inr|number|percent|tonnes|gcal|days|hours), `goodDirection` (up|down), `target?`, `synonyms[]` (Ask AI matching), `description` (shown in info tooltips — write it for a GM, not a DBA)

## Query API contract
```
POST /api/query
{ metrics: string[], dimensions?: string[], filters?: {dim, op, values}[],
  grain?: "day|week|month|quarter|fy|shift", compare?: "target|ly|prior",
  sort?, limit? }
→ { rows, meta: {units, formats}, querySpec }   // querySpec echoes the validated request
Errors: { error: { code: "INVALID_METRIC"|"FORBIDDEN"|..., message } } — message is user-safe
```
- `querySpec` must be returned on every response — it powers "How I computed this" and the audit log
- Comparisons computed server-side; client never re-derives deltas

## Time & locale
- Store UTC, render IST; business day rolls at 06:00 IST (shift A start)
- FY Apr–Mar: `dim_date` carries `fy_label` (FY26), `fy_quarter`, `fy_month_index`
- Shifts: A (06–14), B (14–22), C (22–06), G (general)
- All formatting through `src/lib/format.ts` — snapshot-tested; Indian grouping, ₹ Cr/L auto-scale, signed deltas

## AI tool contracts
- Tools: `run_semantic_query(querySpec)`, `explain_change({metric, periodA, periodB, by?})`, `get_underlying_records({metric, filters, limit≤50})`
- Tool schemas = same Zod schemas as the public API (one source of truth)
- Every AI interaction logged: `ai_audit(user_id, prompt, tool_calls jsonb, query_specs jsonb, model, latency_ms, created_at)`

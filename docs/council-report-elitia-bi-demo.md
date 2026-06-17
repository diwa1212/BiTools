# Council Report — Elitia BI demo build (pre-deploy)

Date: 2026-06-11 · Scope: full app at Day 6 — semantic layer, query/records APIs, AI layer (ask/explain/triage), auth/middleware, RLS migrations, chart kit, six modules · Method: 4-seat council, evidence by execution (greps + live probes + seeded-DB checks), mapped onto the five governance gates.

## Verdict: APPROVE WITH CHANGES → Majors resolved 2026-06-11 (fix pass)
Ship the dry run. Major #1 fixed and re-verified; Major #2 is code-complete, pending only the `sb_secret` key (operational).

| Seat (gates) | Score | Summary |
|---|---|---|
| Correctness & Testing (code gate) | 8.5/10 | Numbers hand-verified daily (coke 432→471 anomaly, P&L reconciles to the rupee, OTIF, SLA). Three real bugs found & fixed in verification: int-division zeroing SLA/HR %, open-PO OTIF inflation, ratio-metric share math. No automated suite (accepted for demo week; manual log in chat). |
| Security & Reliability (security gate) | 8/10 | Single SQL choke point held: injection probe executed as literal, tables intact. 25/25 tables RLS-enabled. Unauth API → 401; invalid ids → 422 envelope; values parameterized; AI tool-calls Zod-validated; no service keys client-side; prompts truncated in audit. Majors below. |
| Architecture & Style (architecture + design gates) | 9/10 | Iron rules held all week: 0 hardcoded colors, 0 raw data access in components, modules are 5-line configs, drill state fully URL-addressable. ADR log current. |
| Clarity & UX (ux gate) | 8.5/10 | Every chart has info text + states; four-level drill works ≤4 clicks; AI answers show "How I computed this"; demo-script beats all reachable. Decomposition tree labels are GM-readable. |

## Blockers
None.

## Majors (fix before the BSP demo, not before the dry run)
1. **[RESOLVED]** Runtime RLS enforcement — every persona-bearing request now runs as role `authenticated` with `request.jwt.claims` set inside a transaction (migration `0003_persona_rls.sql` + `src/lib/db.ts`). Re-verified by execution: `hr.ot_hours` returns 352,202 h as executive and ZERO rows as finance_head through the identical API; production data unaffected; HR records 5 vs 0 rows. This is the live "same API, different rows" demo beat for the IT evaluators.
2. **[CODE-COMPLETE, operationally pending]** DEMO_AUTH_BYPASS — `scripts/create-users.ts` creates the five Supabase Auth users with persona app_metadata the moment `SUPABASE_SECRET_KEY` lands in `.env.local`; then set `DEMO_AUTH_BYPASS=0` on Vercel. Until then the bypass stays, by design, for the dry run.

## Minors
- In-memory rate limiting is per-serverless-instance (acceptable for demo; Upstash post-demo).
- One ungated `console.log` and one `any` remain (scripts path); sweep in polish pass.
- `next build` not run in sandbox (tsc + lint clean; Vercel CI will surface anything residual).
- AI digest on Plant Pulse is rule-based by design until the live key is exercised on Vercel.

## Evidence log (executed)
- Injection probe: `values:["BF7'; drop table fact_gl_line;--"]` → parameterized, null result, `fact_gl_line` intact.
- RLS: `pg_class.relrowsecurity` true for 25/25 public tables.
- Auth: unauthenticated `/api/query` → 401; invalid metric → `{error:{code:"INVALID_METRIC"}}` 422.
- Token discipline: 0 hex literals outside tokens.css; 0 `supabase.from(` in UI; 0 value interpolation in SQL builder.
- Numbers: P&L bridge Σ = EBITDA metric to the rupee; BF-7 explain = planted +39 kg/thm; SLA daily 84–97% post-fix.

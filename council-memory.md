# Council memory — Elitia BI

Standards confirmed by the user/process; regressions against these are auto-Major.

- All data access through the semantic layer (`/api/query` / records API). No SQL in components, pages, or AI prompts — ever.
- User-supplied VALUES are parameterized; identifiers only from the trusted catalog.
- Postgres int/int division truncates: any ratio metric over integer columns must cast `::numeric` (bit us once — SLA/HR %).
- Ratio metrics (rates, %) are non-additive: never present member deltas as "share of net change"; rank by own movement.
- Aggregates over point-in-time facts (stock, open tickets) need `/ count(distinct date)`, not plain sum.
- OTIF-style metrics must exclude not-yet-eligible rows (open POs) — `case when null` traps.
- Anomaly windows must overlap the demo's default periods (last-30d), or scope brief rules to the affected member (BF-7, Rails).
- Design tokens only; Indian formats via `format.ts` exclusively; every chart through the kit (states + tooltip).
- Demo resilience: every AI path needs an offline fallback that still runs real queries.
- File edits in this environment: modify via build-tree + copy back; in-place edits on the mount truncate files.
- RLS demo pattern: execute as `authenticated` + `set_config('request.jwt.claims', …, true)` inside a txn at the single choke point; never connect the app as table owner when claiming row security.

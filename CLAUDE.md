# Elitia Business Intelligence — Engineering Constitution

AI-powered BI platform. Demo target: Bhilai Steel Plant (SAIL). Six modules: Finance, SCM, Production, Quality, HR, Ticketing.
Read `docs/product-blueprint.md` before building anything.

## Stack (locked — see ADRs in docs/standards/architecture.md)

Next.js 15 App Router + TypeScript strict · Tailwind v4 + shadcn/ui · Apache ECharts · Supabase (Postgres/Auth/RLS) · OpenRouter via Vercel AI SDK · Zod · TanStack Table/Virtual + React Query · Vercel hosting.

## Iron rules

1. **All data flows through the semantic layer.** No component, page, or AI tool emits SQL. Everything calls `POST /api/query` (or server-side `runSemanticQuery`). One choke point.
2. **The LLM never writes SQL.** Tool-calling against the semantic catalog only. Validate every tool call with Zod before execution.
3. **Module = config.** New module pages are built from the shared template (Overview / Explorer / Records + drill-throughs) driven by `src/semantics/{module}.ts`. No bespoke one-off pages during demo week.
4. **Drill state lives in the URL.** Filters, drill path, period — all shareable links.
5. **Design tokens only.** No hardcoded colors/spacing/fonts. Tokens in `src/styles/tokens.css` per `docs/standards/design-system.md`.
6. **Indian formats everywhere:** ₹ Cr/Lakh, 1,23,456 grouping, FY Apr–Mar, IST. One `format.ts`, used by all.
7. **Every chart gets**: the shared tooltip, drill handlers, loading skeleton, empty state, error state. The chart kit enforces this — never use raw ECharts in a page.
8. **RLS on every table.** New table without a policy = build failure (checked in CI script).
9. **Secrets in env only.** Service-role key server-side only. Never log PII or full prompts.
10. **Seeded randomness.** Data generator uses fixed seed; demo numbers must be reproducible run-to-run.

## Conventions

- Files: kebab-case. Components: PascalCase. Semantic ids: `module.metric_name` dot notation.
- DB: snake_case; `dim_`/`fact_`/`mv_` prefixes; migrations in `supabase/migrations/`.
- Commits: Conventional Commits (`feat:`, `fix:`, `chore:`...). Small, reviewable units.
- Errors: API returns `{ error: { code, message } }` envelope; UI never shows raw errors.
- Imports: `@/` alias from `src/`. No default exports except Next.js pages/layouts.

## Definition of done (per module/feature)

Type-checks clean (`tsc --noEmit`) · lint clean · renders in light AND dark · works at 1366×768 (their projectors) and 1920×1080 · all 4 drill levels function · tooltips on every chart · loading/empty/error states · Indian number formats · RLS verified with two personas · passes council review.

## Review council (run before marking any module done)

Five gates, definitions in `governance/agents/`: architecture-review, design-review, security-review, code-review, ux-review. Run all via `governance/commands/council.md` (in Claude Code: copy to `.claude/` per `governance/README.md` and use `/council`). A gate failing on a Critical = fix before proceeding. Standards they enforce live in `docs/standards/`.

## Layout

```
src/app/            routes (module pages from template)
src/components/     chart-kit/, ui/, layout/
src/semantics/      {module}.ts metric & dimension configs + catalog
src/lib/            query-builder, format, ai/ (tools, prompts), supabase clients
supabase/           migrations, seed output
scripts/            data generator (run: npm run seed)
docs/               blueprint, standards/, demo-script
assets/branding/    logo + exports
```

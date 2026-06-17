# Design Report: Elitia BI (live — elitia-bi.vercel.app)
**Date:** 2026-06-13 · **Verdict:** REVISE
**Reviewed:** Live production deploy at 1440px — Plant Pulse, Production, Quality (Overview tab); KPI strip, chart grid, drill menu, Ask AI / "Explain this with AI"; DOM + query API probed in-page. · **Not reviewed:** 768/375 mobile widths, Explorer/Records tabs, dark mode (charts were blank so visual review of charts was code-based).

## Scorecard

| Seat | Score /10 | Summary (one line) |
|------|-----------|--------------------|
| UX & Flows | 4 | Every Overview chart renders blank on production — the core analytical surface is dead. |
| Visual Craft | 6 | Clean tokens and KPI cards, but the 6-col grid goes ragged for 5-KPI modules and sparklines add noise. |
| Accessibility | 5 | Heatmap data labels sit at ~2:1 contrast on dark cells (WCAG AA needs 4.5:1). |
| Consistency & Content | 6 | "Explain this with AI" restates the number instead of interpreting; filter/drill affordances are uneven across surfaces. |

## What works
- KPI cards are well-built: value, Δ-vs-plan, Δ-YoY, anomaly "why?" pill, and whole-card drill — these load fast and read cleanly.
- The Ask AI sheet's "How I computed this" traceability and the in-panel answer chart are a genuinely strong, trustworthy pattern (and the answer chart *does* render — see Blocker 1).
- Design tokens are disciplined: no stray hex, consistent radius/shadow, coherent light theme.

## Verdict rationale
The data layer is healthy (the `/api/query` probe returned 200 with 5 rows) but a rendering bug means no ECharts visual on any module Overview ever paints on production. That is a Blocker: the product's primary job — show the chart — fails. Three Majors (heatmap contrast, ragged KPI grid, shallow AI explanation) compound it. Fix the Blocker and Majors, then re-run the council.

## Findings

### Blockers
1. **Overview charts never render on production** — all modules, Overview tab (Plant Pulse, Production, Quality verified)
   Evidence: `document.querySelectorAll('canvas').length === 0` on Quality after full load; chart mount divs have `height:280px` but no canvas. The same `/api/query` call from the page returned `200` with 5 data rows, and the Ask AI answer chart *does* render — so this is a render bug, not missing data.
   Root cause: in `src/components/chart-kit/echart.tsx`, the `echarts.init` effect has `[]` deps and runs once at mount, but on first render `loading` is `true` so the component returns `<ChartSkeleton>` and the `elRef` div is never mounted → `elRef.current` is `null` → the effect early-returns and never initializes. When `loading` flips to `false`, no effect re-runs to init. Charts that start *with* data (the Ask panel) work; charts that start in loading state (every Overview chart, given Supabase latency on Vercel) stay blank forever.
   Fix: move the chart container out of the conditional so the ref node always exists (overlay skeleton/empty/error on top), OR init lazily in the `[option]` effect: `if (!chartRef.current && elRef.current) chartRef.current = echarts.init(elRef.current, undefined, {renderer:'canvas'})` before `setOption`. Verify with `canvas` count > 0 on a cold load.

### Major
2. **Heatmap numbers invisible on dark cells** — `heatmap-chart.tsx`, "Cost vs budget" (Finance) & "Plan attainment" (Production)
   Evidence: label color is hardcoded to `t.text` (#0f172a) while cells are filled `[brand-soft → brand-600 #1e40af]`. Black on #1e40af computes to **2.05:1** — below the 4.5:1 WCAG AA minimum (and 3:1 for large text). High-value (darkest) cells are exactly where the numbers vanish.
   Fix: pick label color per cell from the normalized value — e.g. `color: (val-min)/(max-min) > 0.55 ? '#ffffff' : 'var(--text)'`. Apply the same logic in dark mode (white on bright `#3b82f6` is only ~3.4:1).
3. **KPI grid goes ragged for 5-KPI modules** — `kpi-strip.tsx`, Quality & SCM at 100% zoom
   Evidence: grid class is fixed `xl:grid-cols-6`; computed `grid-template-columns` is six 224px tracks. Quality/SCM have 5 KPIs, so the 6th track is empty — the visible gap on the right you're seeing. Production/Finance/Sales/HR/Tickets have 6 and look fine, which is why it only "sometimes" looks off.
   Fix: make column count track the KPI count, e.g. inline `gridTemplateColumns: \`repeat(\${Math.min(metricIds.length, 6)}, minmax(0,1fr))\`` at the xl breakpoint, or `auto-fit` with a min card width so it's truly dynamic per module.
4. **"Explain this with AI" restates instead of interprets** — drill menu → Ask AI
   Evidence: clicking "Explain this with AI" fires a free-text question `"Explain the {metric} for {name} ({dim})"` into the generic `/api/ai/ask`. Tested response: *"The First-pass yield for Wire rods (Product group) is 97.20%. The unit with the highest First-pass yield is Wire Rod Mill with 97.20%."* — it restates the value, switches the dimension (asked about *product group*, charted *by unit*), and offers no plan comparison, trend, or cause. This is the "explains the field of the column" behavior you flagged.
   Fix: give the explain action its own intent that passes the metric + member + period and forces the model (and the mock route) to return target-vs-actual, direction of trend, and the top contributing driver (reuse `explain_change`). Don't route data-point explanations through the generic narration path.

### Minor
5. **Sparklines on KPI cards** — `kpi-card.tsx` `<Spark>`
   No axis, scale, or interaction; they read as decorative texture under the number. You asked to drop them — agreed, removing them also reclaims vertical space and lets cards shrink to content.
6. **Filter & drilldown affordances are uneven** — module pages
   Drill is only available on charts that declare `clickFilterDim`; there's no explicit filter picker (only removable chips after the fact), and KPI cards / Records rows have no drill entry. A BI tool should expose filter + drilldown consistently on every data surface.

### Nits
- Internal build language is user-visible: "Today's brief… the conversational AI layer (Day 6)…" and "Charts… configured on its build day." Strip day/sprint references from production copy.
- Plant Pulse pinned charts are blank too (same Blocker 1 root cause).
- KPI label truncates ("CHEMISTRY CONFORMA…") with no tooltip on the full label.

## What was measured
- Canvas count after load: **0** across all Overview charts (Quality) → charts not initializing.
- `/api/query` in-page probe: HTTP **200**, **5 rows** returned → data layer healthy.
- Heatmap label contrast: black `#0f172a` on `#1e40af` = **2.05:1** (fail; need 4.5:1).
- KPI grid: computed `grid-template-columns` = six 224px tracks; 5-KPI modules leave one empty.
- AI explain response captured verbatim (Finding 4); no mock/degraded banner shown.

## Regression check vs design memory
No `design-council-memory.md` existed; created alongside this report. No prior repeats to check.

## Recommended next step
Fix Blocker 1 first (one-file change in `echart.tsx`) — it unblocks visual review of everything else — then batch Majors 2–4; the sidebar request and "Explain on each chart" / universal filters are enhancements to schedule after the Blocker is cleared.

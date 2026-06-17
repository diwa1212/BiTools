# Elitia BI — Master Plan to Best-in-Market

**Date:** 2026-06-13 · Companion to `design-report-elitia-bi.md`
Reviewed live on `elitia-bi.vercel.app`: Plant Pulse, Finance, Production, Quality across Overview / Explorer / Records, plus Ask AI and the data-point "Explain this with AI" flow. DOM and `/api/query` probed in-page.

## The one thing to internalize
The data layer is healthy and the design language is strong. What's holding the product back is a **single rendering bug that blanks every chart on production**, plus a thin AI-interpretation layer. Fix those two and Elitia jumps from "looks broken" to "looks premium" almost overnight. Everything below is sequenced around that.

---

## Phase 0 — Stop the bleeding (Blockers) · ~1–2 days
Nothing else matters until charts paint. Each item ends with a measured check.

1. **Chart render bug (universal).** `chart-kit/echart.tsx` — `echarts.init` runs in a `[]` effect at mount, but the ref `div` only exists once `loading` is false; on production every chart starts in loading state, so init early-returns and never re-runs. Confirmed: 0 `<canvas>` on a loaded page, while `/api/query` returns 200 + rows and the Ask-panel chart (which starts with data) paints.
   *Fix:* always mount the ref node; overlay skeleton/empty/error on top instead of returning early — or lazily init inside the `[option]` effect. **Check:** `document.querySelectorAll('canvas').length > 0` on a cold load of every module.
   *Affects:* trend, bar, pareto, heatmap, scatter, waterfall, Plant Pulse pins, Explorer tree.
2. **Records tables stuck in skeleton.** Quality → Records ("Inspection lots", "Ladle chemistry") never resolve. Diagnose whether it's the same mount/loading pattern in `records-table.tsx` or a `/api/records` issue. **Check:** rows visible within 3s.
3. **Explorer renders no decomposition.** Quality → Explorer shows the Decompose control + split chips but no output. Confirm whether output requires a split selection by default or the tree is also blanked by #1. **Check:** a decomposition renders on tab open with a sensible default split.
4. **Verify the surfaces I couldn't confirm:** dark-mode contrast (toggle didn't register in my session), true mobile reflow at 375/390px, the login screen, and the entity drill-through page (`/[module]/d/[dim]/[entity]`). **Check:** screenshot each, no broken layout.

**Gate:** re-run the design council; this clears the current Blocker verdict.

---

## Phase 1 — Your punch list · ~2–4 days
The concrete items you raised, now unblocked.

5. **Dynamic KPI grid (S).** `kpi-strip.tsx` is hardcoded `xl:grid-cols-6`; 5-KPI modules (Quality, SCM) leave an empty 6th column. Drive columns from `metricIds.length` (or `auto-fit minmax`). **Check:** no trailing gap in any module at 100% zoom.
6. **Remove KPI sparklines (S).** Drop `<Spark>` from `kpi-card.tsx`; tighten card height to label + value + deltas + anomaly.
7. **Heatmap label contrast (S).** `heatmap-chart.tsx` labels are fixed `--text` on cells that darken to `#1e40af` → **2.05:1** (AA needs 4.5:1). Pick label color per cell: white when normalized value > ~0.55, else `--text`; mirror in dark mode.
8. **Make "Explain this with AI" actually interpret (M).** Today it sends free text to the generic Ask endpoint and restates the value (and switched dimension in my test). Give it a dedicated intent that passes metric + member + period and forces: actual vs plan, trend direction, and the top contributing driver (reuse `explain_change`). Then test 10–15 data points across modules for relevance.
9. **"Explain this with AI" on every chart (M).** Add the action to each `ChartCard` kebab/header (not just the drill menu), passing the chart's spec + visible result so the model interprets *that* view.
10. **Universal filters + drilldown (M–L).** Add an explicit filter picker (not just removable chips after a drill), and ensure drilldown is reachable from every data surface: KPI cards, all chart types, and Records rows — consistently, with the URL as the source of truth (iron rule 4).
11. **Collapsible left sidebar with per-tab sub-navigation (M).** Collapsible rail (icon-only ↔ expanded, state persisted), and each module expands to its own sub-sections (Overview / Explorer / Records, plus key saved views) so navigation is two-level instead of flat.
12. **Ask AI input polish (S).** Remove the gridded/double-outline around the "Ask about your data…" box; single clean border with one focus ring.
13. **Strip internal build copy (S).** Remove "Day 5/Day 6", "configured on its build day", "Demo build" language from user-facing surfaces.

**Gate:** re-run the council (UX + Accessibility + Consistency seats).

---

## Phase 2 — Premium hardening · ~3–5 days
What separates "works" from "feels world-class."

14. **Accessibility to WCAG 2.2 AA across the board** — full contrast audit in both themes, keyboard navigation for drill menu / tabs / Ask AI, focus-visible everywhere, `prefers-reduced-motion` for the magnetic/shimmer effects.
15. **Responsive down to tablet/phone** — sidebar → drawer, KPI grid reflow, charts get min-heights, Records tables go horizontal-scroll with sticky first column.
16. **State coverage everywhere** — loading skeletons, empty states with a helpful next action, and error states with retry on *every* data surface (charts already have the kit; extend to Records/Explorer).
17. **Perf** — chart canvases lazy-init on scroll into view; prefetch the likely-next drill; keep the KPI strip painting first (it already does well).
18. **Interaction craft pass** — use the `bi-interaction-engineer` skill to spec 60fps micro-interactions (hover/drill/filter transitions, chart enter animations) with exact easing/timings.

---

## Phase 3 — Market-leading differentiators · scoped per appetite
Grounded in what the architecture already supports (semantic layer, Ask AI, pins, URL state). Pick the few that matter most for the demo audience.

- **Saved views & shareable bookmarks** — name a filter+drill+period combo; pin to a personal home. (URL-state foundation already exists.)
- **Proactive anomaly alerts** — the "WHY?" pills become a digest: scheduled morning email/Slack of what moved and why (reuses `explain_change`).
- **Natural-language → dashboard** — "build me a coke-rate watch" assembles a pinned mini-dashboard from Ask AI answers.
- **Comparison mode** — period-over-period and entity-vs-entity side by side on any chart.
- **One-click export to PPT/PDF** — board-ready pack of the current view with the Indian-format numbers and footnotes intact.
- **Annotations & comments** — leave a note on a data point ("BF-7 reline, ignore") that travels with the shareable link.
- **Role-based home** — ED sees Plant Pulse; a shop manager lands on their unit. (Personas already exist.)
- **Drill lineage / "heat genealogy"** — the cross-module drill the Quality copy already promises (lot → heat → production).

---

## Sequencing & method
- Work top-down; **do not start Phase 1 cosmetics before Phase 0 charts paint** — you'd be polishing invisible surfaces.
- Each item is a small Conventional-Commit unit (per CLAUDE.md), type-checks clean, renders light + dark.
- **Council is the gate between phases** (`/design-council` here, `/council` in-repo for the five engineering seats). A Critical on any seat blocks the next phase.
- I'll keep `design-council-memory.md` updated so repeat issues auto-escalate.

## Open decisions for you
1. Scope of Phase 3 — which 2–3 differentiators are demo-critical for Bhilai/SAIL?
2. Is a hard demo date driving this? It changes whether we do Phase 2 fully or triage.
3. Live AI: is a key configured on prod, or should the interpret-layer work assume mock-first? (My explain test showed no live-vs-mock banner — worth confirming.)

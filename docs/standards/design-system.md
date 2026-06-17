# Design System — "Elitia"

Derived from the brand logo (deep blue square, ice-blue/white E). Premium, calm, data-first. The app should feel like Linear/Stripe quality, not like a dashboard builder.

## Color tokens

Brand (from logo):
- `--brand-700: #14437D` · `--brand-600: #1B5FAA` (primary) · `--brand-500: #2470C2` · `--brand-400: #4A8FD6` · `--brand-200: #A9D9EC` (ice accent) · `--brand-50: #EFF6FC`

Neutrals (slate, never pure gray): 25/50/100/200/300/500/700/900 ramp; light bg `#F8FAFC`, dark bg `#0B1320` (blue-black, on-brand), surfaces elevate by 1 step.

Semantic: success `#1A7F4E` / warn `#B45309` / danger `#B42318` / info = brand-500. Each with soft bg variant for badges. KPI direction colors come from metric `goodDirection`, not raw sign (a falling coke rate is GREEN).

Chart palette (categorical, colorblind-checked, brand-anchored):
`#1B5FAA #56A8D8 #E8A33D #2E9E73 #B85CA6 #D96666 #7B8794 #34657F` — max 8 series; beyond that, group into "Other". Sequential ramps: brand blues. Diverging (variance): blue ↔ slate ↔ amber.

Rule: **color encodes meaning or nothing.** Decorative color is banned.

## Typography

- UI: Inter (variable). Numerals: `font-variant-numeric: tabular-nums` on ALL data (KPIs, tables, axes).
- Scale: KPI value 28/600, KPI label 12/500 uppercase tracking-wide, page title 20/600, section 15/600, body 14/400, table/axis 12.5/400, caption 11.5/400.
- Only weights 400/500/600.

## Numbers & units (non-negotiable)

Indian grouping everywhere: `1,23,456`. Currency: `₹ 12.4 Cr`, `₹ 86 L`, auto-scaled. Production: `t`, `kt`, `MT` (million tonnes); `kg/thm`, `Gcal/tcs`. Percentages 1 decimal. Deltas always signed with direction glyph (▲▼) colored by goodDirection. FY labels: `FY26`, periods `Apr–Mar`. One formatter module; snapshot-tested.

## Layout

4px spacing grid. Page: 24px gutters, max-width 1600 centered. Dashboard grid: 12-col, cards span 3/4/6/12. KPI strip: 6-up at ≥1440, 3-up at 1366, 2-up tablet. Radius: cards 12px, inputs/chips 8px, pills full. Borders 1px `--border` (no heavy shadows; elevation = border + subtle shadow `0 1px 2px rgba(2,32,71,.06)`).

## Component anatomy

**KPI card:** label · value · delta chip (vs target + vs LY) · 12-pt sparkline · anomaly pulse-dot (top-right, only when flagged) · whole card clickable → drill. Hover: border brightens to brand-400.

**Chart card:** header (title, info tooltip, kebab: drill/records/ask-AI/export) · plot area · footnote (period, filters inherited). Skeleton shimmer while loading; empty state with one-line reason; error state with retry.

**Tooltip (the signature):** 280px card, 250ms show delay, 0 hide delay on move-between-points. Contents: dimension value (bold) · metric value · Δ vs target & vs LY (colored) · sparkline of that element's trend · top-3 contributor list when hierarchical · footer actions "Drill ↓ · Ask AI ✦". Dark surface in both themes (near-black blue, white text) for contrast pop.

**Filter bar:** sticky under header; chips removable; "Clear all"; period picker right-aligned; chips reflect URL state.

**Decomposition tree:** root KPI node → user (or AI-suggested) dimension splits; nodes show value + share + delta; max depth 5; horizontal scroll with minimap.

## Motion

150ms (hover) / 220ms (panel, drill transition) `cubic-bezier(.2,.8,.2,1)`. Drill-down: old chart fades+scales to 0.98, new slides up 8px. Count-up on KPI values (400ms, once per load). No bouncing, no parallax. `prefers-reduced-motion` honored.

## Themes

Light = default for the demo room (projector-safe contrast). Dark = toggle moment (charts re-theme live — rehearsed wow beat). Every token has both values; verify charts, tooltips, and tables in both before done.

## Accessibility

WCAG 2.1 AA contrast (4.5:1 text, 3:1 large/graphics) · all interactions keyboard-reachable (tooltips on focus too) · charts get `aria-label` summaries + records table as data fallback · focus rings visible (brand-400, 2px offset) · never color-only encoding (icons/labels accompany).

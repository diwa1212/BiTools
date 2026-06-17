# Design Council Memory — Elitia BI

Accumulated design standards, confirmed preferences, and recurring issues. A repeat of anything flagged here is automatically at least Major.

## Confirmed product standards
- Light + dark themes, design tokens only (`src/styles/tokens.css`); brand = blue (`--brand-600 #1e40af`).
- Must work at 1366×768 and 1920×1080; Indian number formats (₹ Cr/Lakh, FY Apr–Mar).
- Every chart needs the shared tooltip, drill handlers, loading/empty/error states (iron rule 7).

## Confirmed user preferences (diwagar)
- No sparklines/graphs on KPI cards — keep cards to label + value + deltas + anomaly.
- KPI grid must be dynamic to the number of KPIs, not a fixed 6-up (5-KPI modules currently leave a gap).
- Wants filters + drilldown available consistently on all data surfaces.
- Wants an "Explain this with AI" action on individual charts that *interprets* the data (plan/trend/driver), not restates it.
- Wants a collapsible left sidebar with per-tab sub-divisions.
- Ask AI input ("Ask about your data") should not show a gridded/double-outline around the prompt box.

## Recurring / watch-list issues
- 2026-06-13: ECharts charts render blank when they start in a loading state (init effect runs before the ref node mounts). Watch for any chart that mounts behind a skeleton.
- 2026-06-13: Heatmap data-label color is a single fixed dark value → fails contrast on dark cells. Any value-on-fill label must pick color per cell luminance.
- 2026-06-13: Internal build language ("Day 5/Day 6", "build day") leaking into user-facing copy.

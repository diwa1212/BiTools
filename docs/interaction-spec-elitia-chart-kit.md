# Interaction Spec — Elitia Chart Kit & Plant Pulse Interaction Layer

Target build: the deployed Elitia BI demo (Next.js 15 / Tailwind v4 / ECharts-canvas). This spec engineers the "premium feel" layer onto the existing token system (`src/styles/tokens.css`). Where this spec diverges from the source playbook (quantum-dark canvas, global glassmorphism), the divergence is deliberate and recorded: the primary demo surface is a 1366×768 projector in light theme, governed by council-memory standards (tokens-only, color-encodes-meaning, WCAG AA). Dark theme receives the full depth treatment as the rehearsed "wow flip".

---

## SECTION 1: SYSTEM TARGETS & USER ENVIRONMENT PSYCHOLOGY

**Persona archetypes & environment profiles**
1. **Executive Director (glance-driven, 10-second patience)** — views a projected 1366×768 canvas at ~3m distance, presenter-controlled cursor. Constraint: hover states must be legible at distance → all hover affordances must move ≥2px or change luminance ≥8%, never rely on subtle color shifts alone.
2. **GM / department head (operator, dual-window laptop)** — 1920×1080, trackpad, moderate data literacy, BSP domain-native. Constraint: cross-filter loops (click → chip → re-query) must complete perceived feedback in ≤120ms even while the network round-trip (~400–900ms to ap-northeast-1) is in flight → optimistic UI states are mandatory.
3. **IT/ERP evaluator (adversarial prober)** — opens DevTools, drags windows, toggles themes mid-interaction. Constraint: zero layout thrash on theme flip (token swap only, no remount), no dropped frames during ECharts re-theme.

**3-step core journey (trigger → extraction → equity)**
1. **Threshold trigger:** KPI card crosses its plan threshold (`offPlan()` true) → localized ambient glow (`box-shadow: 0 0 24px rgba(180,35,24,0.15)` from `--danger` at 15% alpha) + 2px ping dot pulses at 1.6s period. Peripheral vision capture without global alarm.
2. **2-tap root extraction:** Tap 1 — the pulsed "why?" chip fires the Explain Change panel (deterministic contribution analysis, already wired). Tap 2 — an **"Isolate this driver"** macro button on the top contributor row applies `addFilter(dim, topMember.id)` and closes the panel; the whole page re-scopes to the root cause. Two movements, anomaly → isolated cause.
3. **Equity investment:** the instant any filter chip exists or an explorer path is ≥2 levels deep, a contextual micro-action surfaces at the header edge: **"Copy view link"** (URL-as-state already encodes the full drill — zero backend) and a disabled-preview **"Pin to Pulse"** (post-demo roadmap). Saved/shared drill states are stored user effort — the switching-cost sink.

**Variable cognitive payoff:** the Plant Pulse brief already serves non-deterministic narrative findings ("BF-7 coke rate 4.1% over norm — worst on shift C…"). Keep narrative ABOVE charts, one line per finding, max 5, each a navigable link. This is the habit loop: open app → read story → tap → extract.

---

## SECTION 2: BENTO GRID SCHEMATIC & COORDINATE SYSTEM

```
┌─ z0 canvas (light: #F8FAFC flat | dark: #0B1320 + dot-matrix SVG @ 3% opacity, 24px pitch) ──────────┐
│ ┌─ sidebar 216px (z10) ─┐ ┌─ main: max-width 1600px, padding-inline 20px ────────────────────────┐ │
│ │ logo 32px             │ │ topbar h-52px sticky (z40, bg --bg @ 95% + backdrop-blur 8px)        │ │
│ │ nav items 36px rows   │ │ ┌─ KPI strip: grid-template-columns: repeat(6, 1fr); gap: 12px ────┐ │ │
│ │                       │ │ │ [KPI][KPI][KPI][KPI][KPI][KPI]  row height: auto (≈104px)        │ │ │
│ │                       │ │ └───────────────────────────────────────────────────────────────────┘ │ │
│ │                       │ │ ┌─ chart bento: grid-template-columns: repeat(12, 1fr); gap: 16px ─┐ │ │
│ │                       │ │ │ [ trend  col-span-6 ][ pareto col-span-6 ]                        │ │ │
│ │                       │ │ │ [ heatmap ───────────── col-span-12, row ≈ 380px ]                │ │ │
│ │                       │ │ │ [ records ──────────── col-span-12, max-h 480px scroll ]          │ │ │
│ └───────────────────────┘ └─────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

**Z-layer sheet (4 absolute strata)**
| Layer | z-index | Contents | Surface tokens |
|---|---|---|---|
| Quantum canvas | 0 | page bg | light: flat `--bg`; dark: `--bg` + SVG dot grid `rgba(148,163,184,0.03)` |
| Bento cluster | 10 | KPI cards, chart cards, records | light: `--surface` + `1px --border` + `--shadow-card` (flat, projector-safe); dark: `background: rgba(17,27,44,0.62)`, `backdrop-filter: blur(16px) saturate(160%)`, border `1px solid rgba(255,255,255,0.06)` |
| Floating command | 50 | kebab menus, persona menu, Ask AI sheet, filter chips popovers | `box-shadow: 0 16px 48px -12px rgba(0,0,0,0.45)` light / `…0.75` dark |
| Insight focus | 100 | Explain dialog, Ask AI overlay scrim | scrim `rgba(0,0,0,0.30)` + `backdrop-filter: blur(6px) brightness(60%)` (40% brightness fails projector legibility checks — 60% measured floor) |

Grid invariants: 4px base unit; card radius 12px; gaps 12px (KPI) / 16px (bento); KPI strip collapses 6→3→2 columns at 1440/1024 breakpoints; nothing horizontal-scrolls at 1366.

---

## SECTION 3: DEEP-DIVE COMPONENT STATE MACHINE SHEET

Global kinematics rule: every transform transition uses `cubic-bezier(0.25, 1.4, 0.5, 1)` @ 320ms (spring overshoot); every background/color transition uses `cubic-bezier(0.16, 1, 0.3, 1)` @ 200ms. Linear/ease-in/ease-out are banned. All motion gated by `@media (prefers-reduced-motion: reduce)` → transforms become opacity-only @ 120ms, ping/shimmer/magnetic disabled.

| Component ID & Name | Idle Tokens | Hover Mechanics | Active Press Physics | Easing & Duration | Rendering Strategy |
|---|---|---|---|---|---|
| KPI-01 KpiCard (≈248×104px) | `--surface`, 1px `--border`, `--shadow-card`, radius 12px | magnetic pull `translate3d(calc(var(--mx)*0.10), calc(var(--my)*0.10), 0)` capped ±4px; border → `--brand-400`; shadow → `0 4px 16px rgba(2,32,71,0.10)` | `scale(0.97) translate3d(0,1px,0)`; shadow collapses to `--shadow-card` | transform 320ms `cubic-bezier(0.25,1.4,0.5,1)`; border 200ms `cubic-bezier(0.16,1,0.3,1)` | composite-only (`will-change: transform` applied on pointerenter, removed on leave) |
| KPI-02 anomaly "why?" chip (h 18px) | `--danger-soft` pill, 2px ping dot @ 1.6s, text `--danger` 9.5px/500 | pill bg alpha +8%; card-level ambient glow `0 0 24px rgba(180,35,24,0.15)` | `scale(0.94)` | 320ms spring / ping uses `animation: ping 1.6s cubic-bezier(0,0,0.2,1) infinite` | composite (box-shadow on own layer via `transform: translateZ(0)`) |
| CC-01 ChartCard kebab (28×28px) | icon `--text-3`, transparent bg | bg `--surface-2`, icon `--text-2`, cursor pointer | `scale(0.94)` | 200ms color curve; 320ms spring on press | composite |
| TB-01 Tab segment (h 30px) | inactive text `--text-3` on `--surface` rail | text → `--text-2` | active pill: `--brand-soft` bg slides between tabs via FLIP (measure rects → invert → play 240ms) | FLIP 240ms `cubic-bezier(0.25,1.4,0.5,1)` | FLIP, `will-change: transform`, no layout reflow |
| FC-01 Filter chip (h 26px) | `--surface` pill, 1px `--border`, 11.5px text | border `--border-strong`; X icon rotates 90° | `scale(0.94)`; on remove: exit `scale(0.8) opacity 0` 180ms, siblings FLIP-close the gap 240ms | spring transform; FLIP for reflow | FLIP on chip-row reorder |
| AI-01 Ask AI button (h 30px, primary) | `--brand` bg, white 12.5px/500, `--shadow-card` | magnetic pull ±6px @ 0.15 factor; shimmer `::before` 135° gradient `rgba(255,255,255,0) 30% / 0.12 50% / 0 70%`, bg-position sweep −200%→200% over 1.8s, once per hover-enter | `scale(0.94) translate3d(0,1px,0)`; bg → `--brand-strong` | transform 320ms spring; shimmer 1.8s linear (exempt: decorative sweep) | composite; shimmer on pseudo-element with `transform: translateZ(0)` isolation |
| TT-01 Chart tooltip (280px card) | hidden | shows after 45ms inter-point debounce (ECharts `tooltip.showDelay: 45`, `transitionDuration: 0.15`); follows cursor via `translate3d` (ECharts positions transform-based with `appendToBody`) | n/a | position lerp 150ms `cubic-bezier(0.16,1,0.3,1)` | GPU composite — never top/left mutation; canvas hit-test stays in ECharts |
| CH-01 ECharts series update (filter/period change) | previous series visible | on stale query: old series opacity → 30% + skeleton shimmer overlay strip; on fresh data: native ECharts morph `animationDurationUpdate: 380`, `animationEasingUpdate: 'cubicOut'` (canvas equivalent of SVG d-morph) | n/a | 380ms update morph | canvas internal interpolation — zero DOM cost |
| DT-01 Decomposition row (h 34px) | label 12.5px, value bar `--brand` @ 80% | row bg `--surface-2`; ↗ detail icon fades in (opacity 0→1) | selected: `--brand-soft` persists; bar width animates to new ratio | width 320ms spring; opacity 150ms | width transition on inner span (cheap, single row); bars >24 rows switch to instant |
| EX-01 Explain dialog (560px, z100) | closed | n/a | opens: scrim fade 150ms + panel `scale(0.96)→1` & `translateY(8px)→0` spring; **"Isolate this driver"** button on top contributor (see Journey step 2) | panel 320ms spring; scrim 150ms linear-out exempt | composite; scrim `backdrop-filter` promoted once, reused |
| RT-01 Records virtual rows | 36px rows, translateY positioning (TanStack Virtual) | row bg `--surface-2` | n/a | none (scroll-driven) | already composite — virtualizer emits `transform: translateY` ✓ |

Magnetic engine implementation note: one shared `useMagnetic(ref, {factor, cap})` hook writes `--mx/--my` custom properties from `pointermove` (rAF-throttled, passive listener); CSS owns the transform. Pointer coarse (`(pointer: coarse)`) disables the engine entirely — no magnetic pull on the demo laptop's touchscreen.

---

## SECTION 4: CODE ARCHITECTURE & BINDING PIPELINES

**Runtime stack (already deployed — additions marked +):**
- Next.js 15 App Router, React 19 — server-rendered shells, client interaction islands.
- Tailwind v4 JIT + `tokens.css` custom properties — the ONLY color/spacing source; this spec adds `--mx/--my`, ping/shimmer keyframes, and the dark-theme glass tokens to `tokens.css`, nothing inline.
- Radix primitives (dialog/popover) for focus-trap + ARIA on z50/z100 layers.
- Apache ECharts (canvas renderer, tree-shaken `echarts/core`) — series morphing via `animationDurationUpdate: 380`; tooltip `showDelay: 45`, `appendToBody: true`, transform-positioned. Canvas keeps 36k-point series off the DOM entirely.
- **+ Framer Motion (`LayoutGroup` + `layout` prop) scoped to:** tab pill FLIP, filter-chip row FLIP, Explain dialog spring. Bundle cost ≈ 32KB gz, dynamic-imported with the (app) shell — acceptable against the 60fps mandate; everything else stays CSS-only.
- **No additional charting/animation deps.** D3/WebGL unjustified at current point volumes.

**60fps budget enforcement:**
1. Animate only `transform`/`opacity` (+ box-shadow on pre-promoted layers). `top/left/width/height` transitions banned outside DT-01's single-row bar.
2. `will-change` applied on interaction start, removed on settle — never persistent (memory pressure on the 1366 projector laptop's iGPU).
3. Theme flip = class swap on `<html>`; ECharts re-theme via existing MutationObserver `setOption(notMerge)` — one frame of canvas redraw, zero React remounts.
4. Optimistic interaction: filter clicks paint the chip + 30%-dim stale charts in the same frame (perceived ≤16ms); network resolves into the 380ms morph.

**Accessibility & fallback floor (council-auditable):**
- All glass surfaces maintain text contrast ≥4.5:1 against their *composited* background (dark glass `rgba(17,27,44,0.62)` over `#0B1320` composites to ≈`#10192B` — `--text` #F1F5F9 = 13.9:1 ✓).
- `prefers-reduced-motion: reduce` → kill magnetic, shimmer, ping, FLIP; replace with 120ms opacity fades. Already globally scaffolded in `globals.css`; this spec's keyframes must register under the same gate.
- Every kinetic affordance has a static equivalent (border/luminance change) so reduced-motion users lose no information.

**Build order (1 implementation pass, ~半 day):** tokens.css additions → `useMagnetic` hook → KPI-01/AI-01 wiring → tab/chip FLIP (Framer) → ECharts tooltip/morph option flags → EX-01 "Isolate this driver" button → reduced-motion audit → redeploy → design-council re-audit of the live URL.

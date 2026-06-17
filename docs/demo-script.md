# BSP Demo Run-Sheet — Elitia Business Intelligence

18 minutes + Q&A · Audience: ED/CGM, department heads, IT/ERP team · All numbers below are real, verified outputs of the seeded build — say them with confidence, then click and prove them.

## T-1 day
- [ ] Vercel deployment loads on the demo laptop AND a phone hotspot (venue wifi is plan B, hotspot is plan A)
- [ ] Supabase: confirm project is awake (free tier pauses after 7 idle days — open the dashboard once)
- [ ] Run the click-through (docs/deploy.md §D) end to end once; fix nothing new after this point
- [ ] Local fallback ready on the laptop: `pnpm dev` + `DB_MODE=pglite` runs the entire demo offline if venue internet dies
- [ ] Projector test at 1366×768 — light theme; rehearse the dark-mode flip once

## T-2 hours (warm-up)
- [ ] Open every module once on the deployed URL (kills cold starts)
- [ ] Ask AI: fire "why is coke rate up" once (warms OpenRouter path); if slow/flaky → set `AI_MOCK=1` in Vercel env and redeploy — answers stay real, narration becomes scripted
- [ ] Sign in as Executive Director; keep a second browser profile signed in as GM-HR for the RLS beat

## Cast
| Persona | Login | Use in demo |
|---|---|---|
| Executive Director | persona card 1 | Main narrative |
| GM — Finance | card 2 | RLS beat (cannot see HR) |
| GM — HR | card 4 | RLS beat (sees HR) |
| IT / ERP Evaluator | card 5 | Q&A, audit log talk |

## The 18 minutes

**0:00 — Login + Plant Pulse (2 min)**
Pick Executive Director. Land on Plant Pulse.
Say: "One screen, the whole plant — finance, supply chain, production, quality, people, service. Every number here is live from SAP-shaped data and drills four levels down to the document. And the brief writes itself."
Point at Today's brief: BF-7 coke rate flagged, coal cover, rail rejections, SLA, overtime — "the platform reads the plant every morning and tells you where to look. Each line is a link."

**2:00 — Production: find the why (4 min)**
Click the coke-rate brief line → lands in the Explorer decomposing coke rate by unit.
Say: "Coke rate is the costliest number in iron-making. The plant ran ~438 against a 435 norm last month. Who did it?" → BF-7 sits on top at ~452.
Click BF-7 → split by shift → "shift C is the worst — that's a conversation with a shift in-charge, not a month-end mystery."
Click the ↗ on BF-7 → its detail page, 12-month trend with the May excursion visible.
Back on the KPI strip: the coke-rate card shows a red "why?" → click → Explain Change: "deterministic math, not AI guesswork — BF-7 jumped 39 kg/thm, 432 to 471, second half of May."

**6:00 — Finance: rupee-perfect (3 min)**
Sidebar → Finance. P&L bridge: "₹4,607 crore revenue FYTD, down through every cost head to ₹546 crore EBITDA — 11.9% — and ₹271 crore EBIT. This waterfall reconciles to the rupee with the GL."
Heatmap: Energy row glows for the melting shops in May ("+9% over budget").
Records tab → GL line items: "and there are the documents — posting date, cost centre, user. Four clicks from EBITDA to a journal entry."

**9:00 — SCM: the coal story (2 min)**
SCM → stock-cover bars: coking coal at ~7 days against a 12-day norm.
Vendor scatter: "bottom-right is the danger corner — Jharia Coal Traders, 50% OTIF at a 35-day cycle, and they supply the coal that's running out. One screen, procurement decision made."

**11:00 — Quality: genealogy (3 min)**
Quality → rejection Pareto: Internal UT defect on top; rails at 2.19% vs 1.54% last year.
Records → click a May rail inspection's heat (H-7xxxx) → the heat trace: "ladle chemistry, every inspection on that heat, and the SMS order that cast it. The heat number even encodes the furnace — BF-7 again. Same root cause, traced across three modules. This is what 'integrated' actually means."

**14:00 — HR + Ticketing rapid-fire (2 min)**
HR: OT by department — Rolling Mills ~94,000 hours since May, +12% YoY. Safety events drill to the incident record.
Ticketing: SLA by priority — P1 at ~82% vs the 95% commitment, first week of June. Then AI triage: click sample 3 (plant-wide network outage) → P1 / IT-Network with reasoning, instantly. "This module runs on a feed from our ticketing product — proof the platform ingests more than SAP."

**16:00 — Ask AI + RLS close (2 min)**
Ask AI → "why are costs over budget?" → answer cites the ₹80 crore MoM rise, Iron Making 40%, Steel Melting 27% → expand "How I computed this": "the model never writes SQL — it requests governed metrics, and every answer shows its working. That's AI your auditors can live with."
Persona switch → GM — HR → sidebar shrinks; for IT: "same API returns 352,000 OT hours to the ED and zero rows to finance — that's row-level security in the database, not a hidden button."
Dark-mode flip. Close: "Six modules, one semantic layer, four-level drill, AI with an audit trail — built to read your SAP, or anything else."

## Objection handling
- **"How does it connect to our SAP?"** — "The demo data is shaped exactly like your tables — ACDOCA, EKKO/EKPO, AFKO, QMEL. Production connects via BW/ODP or CDS OData extraction, with a flat-file bridge as the fallback; the semantic layer doesn't change."
- **"Is this data real?"** — "Synthetic, generated to BSP's scale and structures, fully reproducible. Point it at one real extract and these screens fill with your numbers."
- **"Why not Power BI / SAC?"** — "Three things: AI that shows its query instead of a black box; any-source instead of vendor lock; and this UX speed. SAC is strong inside SAP's walls — your operational reality is wider."
- **"Security? On-prem?"** — "Row-level security enforced in the database — you watched it. Production deploys on-prem or in your private cloud; SSO/SAML; CERT-In-empanelled VAPT before go-live."
- **"Timeline to production?"** — "Phase 1 in 4–6 weeks: SAP connectivity, SSO, your RBAC matrix, scheduled reports. We'd start with the two modules your team votes for."
- **"What if AI gives a wrong number?"** — "It can't invent one — numbers come only from the governed query layer, and every answer carries the exact query. Turn the narration off and the numbers remain."

## Fallback drills
| Failure | Action | Cost |
|---|---|---|
| OpenRouter slow/down | Vercel env `AI_MOCK=1`, redeploy (~60s) — demo Qs still answer with real data | none visible |
| Venue internet down | Laptop: `pnpm dev` (embedded DB) — full demo offline, AI in offline mode | none visible |
| Supabase hiccup | Same laptop fallback | none visible |
| Projector kills colours | Light theme, zoom 110% | cosmetic |

## After the room says yes
Leave-behind: this repo's blueprint §14 roadmap. Next step to propose: a 2-week paid pilot on one real SAP extract (Finance or Production), their hardware or ours.

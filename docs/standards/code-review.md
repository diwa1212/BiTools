# Code Review & Delivery Protocol

## PR protocol
- Small units: one module-tab, one chart-kit component, one semantic config per PR-sized change
- Conventional Commits; subject ≤72 chars; body says *why*
- Self-review diff before requesting council review; no commented-out code, no stray console.log
- Migrations reviewed separately and never edited after applied — new migration to change

## Review checklist

**Correctness**
- [ ] Numbers verified against a hand-computed case from the seed (every metric gets one spot-check noted in PR)
- [ ] Aggregations respect filters + RLS; totals reconcile across drill levels (parent = Σ children)
- [ ] Time logic: FY Apr–Mar, IST, period comparisons align same-length windows

**Types & boundaries**
- [ ] No `any`, no non-null `!` without comment; Zod at every boundary (API, AI tools, search params)
- [ ] Server/client component split deliberate; no secrets or service clients imported into client files

**Performance**
- [ ] Page ≤3 query API calls; charts virtualize/sample >2k points; tables virtualized
- [ ] No layout shift on load (skeletons sized); ECharts instances disposed on unmount
- [ ] Bundle: no module-level heavy imports in shared chunks (dynamic-import ECharts)

**UX states & polish**
- [ ] Loading / empty / error states present and styled; retry works
- [ ] Light + dark verified; 1366×768 verified; tooltips, drills, breadcrumbs work
- [ ] Formats: Indian numerals, units, signed deltas with goodDirection colors

**Accessibility**
- [ ] Keyboard path through filters → charts → records; visible focus; aria-labels on icon buttons; contrast AA

**Security touchpoints** (full list in security.md)
- [ ] New tables have RLS; new routes have guards; inputs validated; nothing string-concatenated into SQL

## Council gate
Run the council (`governance/commands/council.md`, or the five `governance/agents/*` individually) on the changed scope. Verdicts: PASS / CONCERNS / FAIL-CRITICAL. Criticals block. Concerns get a ticket and may ship during demo week. Record verdicts in the PR/commit description.

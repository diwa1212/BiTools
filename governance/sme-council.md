# SME Verification Council — Workflow

Domain sign-off chain for every Elitia BI module. Runs **after** the engineering council
(architecture / design / security / code / ux) and **before** anything is shown to a client.
Engineering gates ask "is it built right" — this council asks "is it *relevant and correct
for the domain*."

## Chain of approval

```
Module SME ──verifies──▶ SME Report ──▶ C-suite owner ──approves──▶ CEO gate ──▶ DEMO/SHIP
```

No module reaches the CEO without its C-suite owner's signature. The CEO approves only
when all six C-suite owners have signed. Any REJECT at any level returns the module to
engineering with the SME's defect list.

## Seats

| Module     | SME seat (verifies)                  | Reports to | C-suite decision |
|------------|--------------------------------------|------------|------------------|
| Finance    | Steel-plant management accountant     | CFO        | Approve / reject |
| SCM        | Procurement & raw-materials planner   | CSCO       | Approve / reject |
| Production | Blast-furnace / mills operations engineer | COO    | Approve / reject |
| Quality    | Metallurgical QA engineer             | CQO        | Approve / reject |
| HR         | Plant HR / IR officer                 | CHRO       | Approve / reject |
| Ticketing  | IT service-delivery manager           | CIO        | Approve / reject |

Final gate: **CEO** — reviews the six C-suite approvals plus the cross-cutting checklist.

## What every SME verifies (checklist)

1. **KPI relevance** — are these the numbers a real department head watches daily?
   Units, definitions, targets/norms match industry practice (SAIL/steel context).
2. **KPI correctness** — recompute each headline KPI independently against the database;
   value on the dashboard must match to the displayed precision.
3. **Visual read** — every chart answers a question the department actually asks; axis,
   legend, tooltip, Indian number formats (₹ Cr/Lakh, 1,23,456, FY Apr–Mar) correct.
4. **Functionality** — all tabs (Overview/Explorer/Records), all 4 drill levels, filters,
   period presets, CSV export, Ask AI / Explain Change run without error.
5. **Anomaly storyline** — the planted demo anomalies for the module are visible in the
   default view and explainable via drill-down.
6. **States** — loading, empty, error states render; dark and light themes; 1366×768.

## SME report format

```
Module · SME seat · date
Evidence table: KPI | dashboard value | independent recompute | match?
Findings: Critical / Major / Minor (Critical = wrong number or broken flow)
Verdict: PASS / PASS WITH NOTES / FAIL
```

## C-suite review

The C-suite owner reads the SME report, spot-checks one KPI and one drill path, and
signs **APPROVED** or returns it. They own the business consequence of the numbers.

## CEO gate (cross-cutting)

- Six C-suite signatures present
- One narrative across modules (the morning-brief story holds end-to-end)
- Performance: first meaningful paint of any module < 3s warm, no dead clicks
- Security posture: RLS personas verified, no secrets client-side
- Verdict: **GO FOR DEMO / NO-GO**

Each executed run is filed in `docs/sme-council-report.md`.

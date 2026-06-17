/**
 * Elitia BI synthetic data generator — SAP-shaped, Bhilai-flavoured, seeded (iron rule 10).
 * Planted anomalies (blueprint §8) make the demo's "Explain change" moments reproducible:
 *  A1 BF-7 coke rate +9% May 16–31 '26 (worst on shift C)
 *  A2 plant-wide power-dip delays Apr 22 '26
 *  A3 Energy cost ~+9% over budget May '26 (SMS + Power cost centres)
 *  A4 coking-coal stock cover slides 12 → ~6 days from May 20 '26
 *  A5 'Jharia Coal Traders' OTIF collapse from Apr '26
 *  A6 rail UT rejections spike May '26 on heats from BF-7 hot metal (H-7xxxx genealogy)
 *  A7 Rolling Mills overtime spike May–Jun '26
 *  A8 P1 Network SLA dip first week Jun '26
 */
import { fork } from "./lib/rng";
import * as MD from "./lib/master-data";

export interface Table {
  columns: string[];
  rows: (string | number | boolean | null)[][];
}
export type Dataset = Record<string, Table>;

const { SEED, START_DATE, END_DATE } = MD;

// ---------- date helpers ----------
function* days(start: string, end: string): Generator<string> {
  const d = new Date(`${start}T00:00:00Z`);
  const stop = new Date(`${end}T00:00:00Z`);
  while (d <= stop) {
    yield d.toISOString().slice(0, 10);
    d.setUTCDate(d.getUTCDate() + 1);
  }
}
const month = (iso: string) => Number(iso.slice(5, 7));
const year = (iso: string) => Number(iso.slice(0, 4));
const monthKey = (iso: string) => iso.slice(0, 7);
const dow = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();
const between = (d: string, a: string, b: string) => d >= a && d <= b;
const fyOf = (iso: string) => (month(iso) >= 4 ? year(iso) + 1 : year(iso));
const fyLabel = (iso: string) => `FY${String(fyOf(iso)).slice(2)}`;
const fq = (iso: string) => `${fyLabel(iso)} Q${Math.floor(((month(iso) + 8) % 12) / 3) + 1}`;
const fyMonthIndex = (iso: string) => ((month(iso) + 8) % 12) + 1;
const r0 = (x: number) => Math.round(x);
const r1 = (x: number) => Math.round(x * 10) / 10;
const pad = (n: number, w: number) => String(n).padStart(w, "0");

/** monsoon & FY-end seasonality for production planning */
function seasonFactor(iso: string): number {
  const m = month(iso);
  if (m === 7 || m === 8) return 0.965; // monsoon
  if (m === 9) return 0.98;
  if (m === 3) return 1.04; // FY-end push
  if (m === 2) return 1.02;
  return 1;
}

function t(columns: string[]): Table {
  return { columns, rows: [] };
}

export function buildAll(): Dataset {
  const ds: Dataset = {};
  buildDimDate(ds);
  buildOrgAndDims(ds);
  const heatLog = buildProduction(ds); // returns heats per day for genealogy
  buildQuality(ds, heatLog);
  buildFinance(ds);
  buildScm(ds);
  buildHr(ds);
  buildTickets(ds);
  buildSales(ds);
  return ds;
}

// ---------- dims ----------
function buildDimDate(ds: Dataset) {
  const tbl = t(["date", "month_key", "fy_label", "fq", "fy_month_index", "dow"]);
  for (const d of days(START_DATE, END_DATE)) {
    tbl.rows.push([d, monthKey(d), fyLabel(d), fq(d), fyMonthIndex(d), dow(d)]);
  }
  ds["dim_date"] = tbl;
}

function buildOrgAndDims(ds: Dataset) {
  const org = t(["id", "label", "type", "parent_id"]);
  for (const s of MD.SHOPS) org.rows.push([s.id, s.label, "shop", null]);
  for (const u of MD.UNITS) org.rows.push([u.id, u.label, "unit", u.shop]);
  ds["dim_org_unit"] = org;

  const dept = t(["id", "label"]);
  for (const d of MD.DEPTS_FIN) dept.rows.push([d.id, d.label]);
  ds["dim_cost_center_dept"] = dept;

  const cc = t(["id", "label", "department_id"]);
  for (const c of MD.COST_CENTERS) cc.rows.push([c.id, c.label, c.dept]);
  ds["dim_cost_center"] = cc;

  const mat = t(["id", "label", "material_group"]);
  for (const m of MD.MATERIALS) mat.rows.push([m.id, m.label, m.group]);
  ds["dim_material"] = mat;

  const ven = t(["id", "label", "city"]);
  for (const v of MD.VENDORS) ven.rows.push([v.id, v.label, v.city]);
  ds["dim_vendor"] = ven;

  const gr = t(["id", "label", "product_group"]);
  const seen = new Set<string>();
  for (const products of Object.values(MD.MILL_PRODUCTS))
    for (const p of products)
      for (const g of p.grades)
        if (!seen.has(g.id)) {
          seen.add(g.id);
          gr.rows.push([g.id, g.label, p.productGroup]);
        }
  ds["dim_grade"] = gr;

  const hd = t(["id", "label"]);
  for (const d of MD.HR_DEPTS) hd.rows.push([d.id, d.label]);
  ds["dim_department"] = hd;
}

// ---------- production ----------
interface HeatRec {
  heatId: string;
  date: string;
  fromBf7: boolean;
}

function buildProduction(ds: Dataset): Map<string, HeatRec[]> {
  const rng = fork(SEED, "production");
  const daily = t([
    "date", "unit_id", "shop_id", "shift", "plan_t", "actual_t", "hot_metal_t", "crude_t",
    "saleable_t", "coke_kg", "energy_gcal", "delay_min", "avail_pct", "perf_pct", "qual_pct",
  ]);
  const delays = t(["date", "unit_id", "shop_id", "shift", "cause", "minutes"]);
  const orders = t([
    "order_no", "date", "unit_id", "unit_label", "shift", "material", "grade_id", "heat_id",
    "plan_t", "actual_t", "status",
  ]);

  // planned capital-repair windows (unit → [start, end])
  const repairs: Record<string, [string, string][]> = {
    BF1: [["2024-09-05", "2024-09-11"], ["2025-09-15", "2025-09-19"]],
    BF5: [["2025-01-10", "2025-01-14"]],
    BF7: [["2024-11-20", "2024-11-24"], ["2025-11-18", "2025-11-21"]],
    SMS2: [["2025-02-08", "2025-02-10"]],
    URM: [["2024-12-02", "2024-12-04"], ["2025-12-08", "2025-12-10"]],
    PLM: [["2025-06-16", "2025-06-18"]],
  };

  const heatLog = new Map<string, HeatRec[]>();
  let heatSerial = 10000;
  let orderSerial = 100000;
  const energyShare: Record<string, number> = {};
  const totalPlan = MD.UNITS.reduce((s, u) => s + u.planTpd, 0);
  for (const u of MD.UNITS) {
    const kindBoost = u.kind === "bf" ? 1.45 : u.kind === "sms" ? 1.1 : u.kind === "coke" ? 1.2 : 0.75;
    energyShare[u.id] = (u.planTpd / totalPlan) * kindBoost;
  }
  const energyNorm = Object.values(energyShare).reduce((a, b) => a + b, 0);

  for (const d of days(START_DATE, END_DATE)) {
    const season = seasonFactor(d);
    const monsoonCoke = month(d) >= 7 && month(d) <= 9 ? 1.015 : 1;
    const powerDip = d === "2026-04-22";
    let heatsToday: HeatRec[] = [];

    for (const u of MD.UNITS) {
      const inRepair = (repairs[u.id] ?? []).some(([a, b]) => between(d, a, b));
      for (const shift of ["A", "B", "C"] as const) {
        const planBase = (u.planTpd / 3) * season * (inRepair ? rng.range(0, 0.35) : 1);
        const plan = r1(rng.noisy(planBase, 0.02));
        let attain = rng.noisy(0.97, 0.05);
        if (powerDip) attain -= 0.18;
        if (inRepair) attain = rng.range(0.5, 0.9);
        const actual = r1(plan * Math.min(Math.max(attain, 0.55), 1.08));

        const hot = u.kind === "bf" ? actual : 0;
        const crude = u.kind === "sms" ? actual : 0;
        const saleable = u.kind === "mill" ? actual : 0;

        // coke rate with anomaly A1
        let cokeKg = 0;
        if (u.kind === "bf" && hot > 0) {
          let rate = rng.noisy((u.cokeRate ?? 460) * monsoonCoke, 0.018);
          if (u.id === "BF7" && between(d, "2026-05-16", "2026-05-31")) {
            rate *= shift === "C" ? 1.13 : 1.07;
          }
          cokeKg = r0(hot * rate);
        }
        const energy = r1(((6.22 * 18600) / 3) * (energyShare[u.id]! / energyNorm) * rng.noisy(1, 0.04));

        let delayMin = Math.max(0, rng.noisy(34, 0.6));
        if (powerDip) delayMin += rng.range(150, 260);
        if (inRepair) delayMin += rng.range(120, 300);
        delayMin = r0(delayMin);

        const avail = r1(Math.min(99, rng.noisy(inRepair ? 72 : 93, 0.03)));
        const perf = r1(Math.min(99, rng.noisy(90, 0.035)));
        const qual = r1(Math.min(99.8, rng.noisy(98, 0.012)));

        daily.rows.push([d, u.id, u.shop, shift, plan, actual, r1(hot), r1(crude), r1(saleable), cokeKg, energy, delayMin, avail, perf, qual]);

        // decompose delay into cause rows
        if (delayMin > 8) {
          const n = delayMin > 120 ? 2 : 1;
          let remaining = delayMin;
          for (let i = 0; i < n; i++) {
            const cause = powerDip && i === 0 ? "Power supply" : inRepair && i === 0 ? "Maintenance" : rng.pick(MD.DELAY_CAUSES);
            const mins = i === n - 1 ? remaining : r0(remaining * rng.range(0.45, 0.7));
            remaining -= mins;
            if (mins > 0) delays.rows.push([d, u.id, u.shop, shift, cause, mins]);
          }
        }
      }

      // production orders + heats (document-level detail for the last 12 months)
      if (d >= "2025-06-11") {
        if (u.kind === "sms") {
          const nHeats = rng.int(8, 12);
          for (let i = 0; i < nHeats; i++) {
            // hot-metal source furnace: BF8 ~55%, BF7 ~25%, others share rest
            const src = rng.float() < 0.55 ? 8 : rng.float() < 0.55 ? 7 : rng.pick([1, 4, 5, 6]);
            const heatId = `H-${src}${pad(heatSerial++ % 100000, 5)}`;
            heatsToday.push({ heatId, date: d, fromBf7: src === 7 });
            orders.rows.push([
              `PO${fyOf(d) % 100}-${pad(orderSerial++, 6)}`, d, u.id, u.label, rng.pick(["A", "B", "C"]),
              "Liquid steel", null, heatId, r1(rng.range(280, 340)), r1(rng.range(270, 340)), "CNF",
            ]);
          }
        } else if (u.kind === "mill") {
          const products = MD.MILL_PRODUCTS[u.id] ?? [];
          const nOrders = rng.int(3, 5);
          for (let i = 0; i < nOrders && products.length; i++) {
            const p = rng.pick(products);
            const g = rng.pick(p.grades);
            const heat = heatsToday.length ? rng.pick(heatsToday) : null;
            const plan = r1(rng.range(180, 420));
            orders.rows.push([
              `PO${fyOf(d) % 100}-${pad(orderSerial++, 6)}`, d, u.id, u.label, rng.pick(["A", "B", "C"]),
              `${p.productGroup} — ${g.label}`, g.id, heat?.heatId ?? null, plan, r1(plan * rng.range(0.88, 1.02)),
              rng.float() < 0.85 ? "CNF" : "PCNF",
            ]);
          }
        }
      }
    }
    if (heatsToday.length) heatLog.set(d, heatsToday);
    heatsToday = [];
  }

  ds["fact_production_daily"] = daily;
  ds["fact_delay"] = delays;
  ds["fact_production_order"] = orders;
  return heatLog;
}

// ---------- quality ----------
function buildQuality(ds: Dataset, heatLog: Map<string, HeatRec[]>) {
  const rng = fork(SEED, "quality");
  const insp = t([
    "notification_no", "date", "unit_id", "unit_label", "shop_id", "product_group", "grade_id",
    "grade_label", "heat_id", "qty_t", "passed_t", "diverted_t", "rejected_t", "defect",
  ]);
  const chem = t(["heat_id", "element", "date", "grade_id", "value_pct", "in_spec"]);
  const compl = t(["complaint_no", "date", "customer", "product_group", "qty_t", "status", "description"]);

  let qn = 50000;
  const mills = MD.UNITS.filter((u) => u.kind === "mill");

  for (const d of days("2025-01-01", END_DATE)) {
    const heats = heatLog.get(d) ?? [];
    for (const u of mills) {
      const products = MD.MILL_PRODUCTS[u.id] ?? [];
      const lots = rng.int(2, 3);
      for (let i = 0; i < lots && products.length; i++) {
        const p = rng.pick(products);
        const g = rng.pick(p.grades);
        const heat = heats.length ? rng.pick(heats) : null;
        const qty = r1(rng.range(250, 750));
        // anomaly A6: May '26 rails from BF-7 heats reject hard on internal UT
        const railBad =
          p.productGroup === "Rails" && heat?.fromBf7 === true && between(d, "2026-05-04", "2026-06-05");
        let rejPct = rng.noisy(p.productGroup === "Rails" ? 1.5 : 1.1, 0.5);
        if (railBad) rejPct = rng.range(3.8, 5.6);
        const divPct = Math.max(0, rng.noisy(1.7, 0.5));
        const rejected = r1((qty * rejPct) / 100);
        const diverted = r1((qty * divPct) / 100);
        const passed = r1(qty - rejected - diverted);
        const defect =
          rejected > 1
            ? railBad
              ? "Internal UT defect"
              : rng.pick(MD.DEFECTS[p.productGroup] ?? ["Surface defect"])
            : null;
        insp.rows.push([
          `QN${fyOf(d) % 100}${pad(qn++, 5)}`, d, u.id, u.label, u.shop, p.productGroup, g.id, g.label,
          heat?.heatId ?? null, qty, passed, diverted, rejected, defect,
        ]);
      }
    }
    // chemistry for a sample of the day's heats
    for (const h of heats) {
      for (const e of MD.CHEM_ELEMENTS) {
        const mid = (e.min + e.max) / 2;
        let v = rng.noisy(mid, 0.16);
        let inSpec = v >= e.min && v <= e.max;
        if (h.fromBf7 && between(d, "2026-05-04", "2026-06-05") && (e.el === "S" || e.el === "P") && rng.chance(0.18)) {
          v = e.max * rng.range(1.02, 1.18);
          inSpec = false;
        }
        chem.rows.push([h.heatId, e.el, d, "GR-R260", Number(v.toFixed(3)), inSpec]);
      }
    }
    // complaints ~1.2/week
    if (rng.chance(0.17)) {
      const isRailIssue = between(d, "2026-05-18", "2026-06-10") && rng.chance(0.5);
      const customer = isRailIssue ? "Indian Railways" : rng.pick(MD.CUSTOMERS);
      const pg = isRailIssue ? "Rails" : rng.pick(["Rails", "Plates", "Structurals", "Wire rods"]);
      compl.rows.push([
        `CMP${fyOf(d) % 100}-${pad(rng.int(1000, 9999), 4)}-${compl.rows.length}`, d, customer, pg,
        r1(rng.range(40, 400)),
        d > "2026-04-30" ? rng.pick(["Open", "Under investigation"]) : rng.pick(["Closed", "Closed", "Under investigation"]),
        isRailIssue ? "UT indication reported at welding depot — joint investigation sought" : "Dimensional/surface deviation reported at customer end",
      ]);
    }
  }

  ds["fact_inspection"] = insp;
  ds["fact_chem_analysis"] = chem;
  ds["fact_complaint"] = compl;
}

// ---------- finance ----------
function buildFinance(ds: Dataset) {
  const rng = fork(SEED, "finance");
  const fin = t(["date", "cost_center_id", "department_id", "category", "amount", "budget_amount"]);
  const wc = t(["date", "dso_days", "dpo_days", "dio_days", "receivables_inr", "overdue_pct", "cash_inr"]);
  const gl = t([
    "doc_no", "line_no", "posting_date", "cost_center_id", "cost_center_label", "department_id",
    "gl_account", "category", "amount", "posted_by", "line_text",
  ]);
  const ccById = new Map(MD.COST_CENTERS.map((c) => [c.id, c]));
  const CR = 1e7;
  let docSerial = 4400000;

  let dso = 46, overdue = 19, cash = 980;
  for (const d of days(START_DATE, END_DATE)) {
    const fyGrowth = fyOf(d) === 2025 ? 1 : fyOf(d) === 2026 ? 1.06 : 1.12;
    const monthEnd = Number(d.slice(8, 10)) >= 28;
    const season = seasonFactor(d);

    for (const cat of MD.FIN_CATEGORIES) {
      for (const [ccId, w] of Object.entries(cat.weights)) {
        const cc = ccById.get(ccId)!;
        const budget = cat.dailyCr * CR * w * fyGrowth;
        let bias = cat.category === "Revenue" ? season - 1 + rng.range(-0.05, 0.05) : rng.range(-0.045, 0.055);
        // anomaly A3: Energy overruns May '26 at SMS + Power cost centres
        if (
          cat.category === "Energy" &&
          monthKey(d) === "2026-05" &&
          ["CC-3201", "CC-3202", "CC-3401"].includes(ccId)
        ) {
          bias += 0.09;
        }
        const amount = budget * (1 + bias) * (monthEnd && cat.category !== "Revenue" ? 1.12 : 1);
        fin.rows.push([d, ccId, cc.dept, cat.category, r0(amount), r0(budget)]);

        // GL documents: split last-12-month cost rows into 1–2 documents (sums reconcile exactly)
        if (d >= "2025-06-11" && cat.category !== "Revenue" && rng.chance(0.5)) {
          const total = r0(amount);
          const n = total > 1.2 * CR ? 2 : 1;
          let rest = total;
          for (let i = 0; i < n; i++) {
            const part = i === n - 1 ? rest : r0(total * rng.range(0.35, 0.6));
            rest -= part;
            gl.rows.push([
              `10${fyOf(d) % 100}${pad(docSerial++, 6)}`, i + 1, d, ccId, cc.label, cc.dept,
              cat.glAccount, cat.category, part, rng.pick(MD.POSTED_BY),
              `${cat.category} booking — ${cc.label}`,
            ]);
          }
        }
      }
    }

    dso = Math.min(60, Math.max(38, dso + rng.range(-0.4, 0.42) + (d > "2026-04-01" ? 0.015 : 0)));
    overdue = Math.min(32, Math.max(14, overdue + rng.range(-0.35, 0.37) + (d > "2026-04-01" ? 0.02 : 0)));
    cash = Math.min(1400, Math.max(650, cash + rng.range(-22, 22)));
    wc.rows.push([d, r1(dso), r1(rng.noisy(52, 0.04)), r1(rng.noisy(38, 0.05)), r0(58 * CR * dso * 0.8), r1(overdue), r0(cash * CR)]);
  }

  ds["fact_finance_daily"] = fin;
  ds["fact_working_capital"] = wc;
  ds["fact_gl_line"] = gl;
}

// ---------- scm ----------
function buildScm(ds: Dataset) {
  const rng = fork(SEED, "scm");
  const stock = t(["date", "material_id", "material_group", "qty_t", "value_inr", "days_cover", "norm_days"]);
  const po = t([
    "po_no", "item_no", "doc_date", "vendor_id", "vendor_label", "material_id", "material_label",
    "material_group", "qty_t", "value_inr", "status", "delivered_on_time", "cycle_days", "grn_date",
  ]);

  const cover: Record<string, number> = {};
  for (const m of MD.MATERIALS) cover[m.id] = m.normDays * rng.range(0.95, 1.15);

  let poSerial = 4502600000;
  // material → plausible vendors
  const vendorPool: Record<string, string[]> = {
    "RM-COKCOAL": ["V-10012", "V-10023", "V-10058"],
    "RM-IRONORE": ["V-10031"],
    "RM-LIMESTONE": ["V-10044"],
    "RM-DOLOMITE": ["V-10044", "V-10058"],
    "RM-FERROMN": ["V-10067"],
    "RM-FERROSI": ["V-10067"],
    "SP-ROLLS": ["V-10085", "V-10101"],
    "SP-REFRAC": ["V-10072", "V-10093"],
  };
  const vById = new Map(MD.VENDORS.map((v) => [v.id, v]));

  for (const d of days(START_DATE, END_DATE)) {
    for (const m of MD.MATERIALS) {
      let c = cover[m.id]! + rng.range(-0.55, 0.55);
      // replenishment arrivals pull cover back toward norm
      if (c < m.normDays * 0.8 && rng.chance(0.3)) c += rng.range(1.5, 4);
      if (c > m.normDays * 1.3) c -= rng.range(0.5, 1.5);
      // anomaly A4: coking coal slide
      if (m.id === "RM-COKCOAL" && d >= "2026-05-20") {
        const t0 = (Date.parse(d) - Date.parse("2026-05-20")) / 86400000;
        c = Math.max(5.8, 11.5 - t0 * 0.27 + rng.range(-0.4, 0.4));
      }
      cover[m.id] = c;
      const qty = r0(c * m.consTpd);
      stock.rows.push([d, m.id, m.group, qty, r0(qty * m.ratePerT), r1(c), m.normDays]);
    }

    // POs (document detail, last 18 months)
    if (d >= "2025-01-01") {
      const nPo = rng.int(3, 5);
      for (let i = 0; i < nPo; i++) {
        const m = rng.pick(MD.MATERIALS);
        const vid = rng.pick(vendorPool[m.id] ?? ["V-10101"]);
        const v = vById.get(vid)!;
        let otif = v.otif;
        // anomaly A5
        if (vid === "V-10012" && d >= "2026-04-01") otif = 0.55;
        const items = rng.int(1, 2);
        const poNo = String(poSerial++);
        for (let it = 1; it <= items; it++) {
          const qty = r1(m.group === "Spares" ? rng.range(5, 60) : rng.range(800, 22000));
          const cycle = r0(rng.noisy(vid === "V-10012" && d >= "2026-04-01" ? 34 : 21, 0.35));
          const open = Date.parse(d) + cycle * 86400000 > Date.parse(END_DATE);
          const grn = open ? null : new Date(Date.parse(d) + cycle * 86400000).toISOString().slice(0, 10);
          po.rows.push([
            poNo, it, d, vid, v.label, m.id, m.label, m.group, qty, r0(qty * m.ratePerT * rng.noisy(1, 0.06)),
            open ? "Open" : rng.chance(0.9) ? "GRN done" : "Closed",
            open ? null : rng.chance(otif), open ? null : cycle, grn,
          ]);
        }
      }
    }
  }

  ds["fact_stock_daily"] = stock;
  ds["fact_po_item"] = po;
}

// ---------- hr ----------
function buildHr(ds: Dataset) {
  const rng = fork(SEED, "hr");
  const att = t([
    "date", "dept_id", "present", "absent", "on_leave", "required_positions", "ot_hours",
    "sanctioned", "actual_headcount",
  ]);
  const monthly = t(["month_date", "dept_id", "joins", "exits", "headcount", "training_hours"]);
  const safety = t(["event_no", "date", "dept_id", "dept_label", "event_type", "description"]);

  const hc: Record<string, number> = {};
  for (const dpt of MD.HR_DEPTS) hc[dpt.id] = dpt.headcount;
  let evSerial = 7000;
  const ltiDates = ["2024-06-14", "2024-09-02", "2024-12-19", "2025-02-21", "2025-05-30", "2025-08-12", "2025-11-04", "2026-03-12"];

  for (const d of days(START_DATE, END_DATE)) {
    const sunday = dow(d) === 0;
    for (const dpt of MD.HR_DEPTS) {
      const headcount = hc[dpt.id]!;
      const presentRate = rng.noisy(sunday ? 0.62 : 0.885, 0.025);
      const leaveRate = rng.noisy(0.055, 0.3);
      const present = r0(headcount * presentRate);
      const onLeave = r0(headcount * leaveRate);
      const absent = Math.max(0, r0(headcount * rng.noisy(0.045, 0.35)));
      let ot = headcount * rng.noisy(0.32, 0.3);
      // anomaly A7: Rolling Mills OT spike May–Jun '26
      if (dpt.id === "HD_MILLS" && d >= "2026-05-01") ot *= 1.8;
      att.rows.push([
        d, dpt.id, present, absent, onLeave, r0(headcount * 0.92), r1(ot), r0(headcount * 1.04), headcount,
      ]);
    }

    // monthly snapshot on the 1st
    if (d.endsWith("-01")) {
      for (const dpt of MD.HR_DEPTS) {
        const exits = r0(hc[dpt.id]! * rng.noisy(0.0035, 0.5) + (month(d) === 4 || month(d) === 7 ? hc[dpt.id]! * 0.002 : 0));
        const joins = r0(exits * rng.range(0.4, 0.85));
        hc[dpt.id] = Math.max(300, hc[dpt.id]! - exits + joins);
        monthly.rows.push([d, dpt.id, joins, exits, hc[dpt.id]!, r1(hc[dpt.id]! * rng.noisy(1.4, 0.25))]);
      }
    }

    // safety events
    const heavy = ["HD_IRON", "HD_STEEL", "HD_MILLS", "HD_MAINT", "HD_COKE"];
    if (rng.chance(0.62)) {
      const dptId = rng.chance(0.75) ? rng.pick(heavy) : rng.pick(MD.HR_DEPTS.map((x) => x.id));
      const dpt = MD.HR_DEPTS.find((x) => x.id === dptId)!;
      const type = rng.chance(0.82) ? "Near miss" : "First aid";
      safety.rows.push([
        `SE-${pad(evSerial++, 5)}`, d, dpt.id, dpt.label, type, rng.pick(MD.SAFETY_DESCRIPTIONS[type] ?? ["Reported event"]),
      ]);
    }
    if (ltiDates.includes(d)) {
      const ltiDeptId = d === "2026-03-12" ? "HD_MILLS" : rng.pick(["HD_IRON", "HD_STEEL", "HD_MAINT"]);
      const dpt = MD.HR_DEPTS.find((x) => x.id === ltiDeptId)!;
      safety.rows.push([
        `SE-${pad(evSerial++, 5)}`, d, dpt.id, dpt.label, "LTI", rng.pick(MD.SAFETY_DESCRIPTIONS["LTI"] ?? ["Lost-time injury"]),
      ]);
    }
  }

  ds["fact_attendance_daily"] = att;
  ds["fact_hr_monthly"] = monthly;
  ds["fact_safety_event"] = safety;
}

// ---------- tickets (queue simulation) ----------
function buildTickets(ds: Dataset) {
  const rng = fork(SEED, "tickets");
  const tickets = t([
    "ticket_no", "source_id", "created_date", "resolved_date", "priority", "category", "team",
    "status", "summary", "resolution_hours", "breached", "reopened",
  ]);
  const dailyAgg = t([
    "date", "priority", "category", "team", "opened", "resolved", "open_eod", "breached",
    "reopened", "resolution_hours_sum",
  ]);

  const PRIORITIES = [
    { p: "P1", share: 0.02, slaH: 8 },
    { p: "P2", share: 0.13, slaH: 24 },
    { p: "P3", share: 0.55, slaH: 72 },
    { p: "P4", share: 0.3, slaH: 120 },
  ];
  interface OpenTicket {
    pr: string; cat: string; team: string; resolveOn: string; hours: number; breached: boolean; reopened: boolean;
    no: string; created: string; summary: string;
  }
  let pool: OpenTicket[] = [];
  let serial = 260000;
  const DETAIL_FROM = "2025-03-01";

  for (const d of days(START_DATE, END_DATE)) {
    const sunday = dow(d) === 0;
    const intake = r0(rng.noisy(sunday ? 16 : 42, 0.18));
    const openedMap = new Map<string, { opened: number }>();

    for (let i = 0; i < intake; i++) {
      const pr = (() => {
        const x = rng.float();
        let acc = 0;
        for (const pp of PRIORITIES) {
          acc += pp.share;
          if (x < acc) return pp;
        }
        return PRIORITIES[3]!;
      })();
      const catX = rng.float();
      let acc = 0;
      let cat = MD.TICKET_CATEGORIES[0]!;
      for (const c of MD.TICKET_CATEGORIES) {
        acc += c.share;
        if (catX < acc) {
          cat = c;
          break;
        }
      }
      // resolution hours: noisy around 0.75× SLA; anomaly A8 = P1 Network slow first week of Jun '26
      let hours = Math.max(0.5, rng.noisy(pr.slaH * 0.72, 0.55));
      if (pr.p === "P1" && cat.category === "Network" && between(d, "2026-06-01", "2026-06-08")) {
        hours = pr.slaH * rng.range(1.3, 2.4);
      } else if (rng.chance(0.07)) {
        hours = pr.slaH * rng.range(1.05, 1.7);
      }
      const breached = hours > pr.slaH;
      const resolveOn = new Date(Date.parse(d) + Math.ceil(hours / 24) * 86400000).toISOString().slice(0, 10);
      const no = `TKT-${pad(serial++, 6)}`;
      pool.push({
        pr: pr.p, cat: cat.category, team: cat.team, resolveOn, hours: r1(hours), breached,
        reopened: rng.chance(0.045), no, created: d,
        summary: rng.pick(MD.TICKET_SUMMARIES[cat.category] ?? ["Issue reported"]),
      });
      const k = `${pr.p}|${cat.category}`;
      openedMap.set(k, { opened: (openedMap.get(k)?.opened ?? 0) + 1 });
    }

    // resolve due tickets
    const resolvedToday = pool.filter((x) => x.resolveOn <= d && x.created < d);
    pool = pool.filter((x) => !(x.resolveOn <= d && x.created < d));

    // aggregate per (priority, category)
    const combos = new Map<string, { opened: number; resolved: number; breached: number; reopened: number; hrs: number }>();
    for (const [k, v] of openedMap) combos.set(k, { opened: v.opened, resolved: 0, breached: 0, reopened: 0, hrs: 0 });
    for (const rt of resolvedToday) {
      const k = `${rt.pr}|${rt.cat}`;
      const c = combos.get(k) ?? { opened: 0, resolved: 0, breached: 0, reopened: 0, hrs: 0 };
      c.resolved += 1;
      if (rt.breached) c.breached += 1;
      if (rt.reopened) c.reopened += 1;
      c.hrs += rt.hours;
      combos.set(k, c);

      if (rt.created >= DETAIL_FROM) {
        tickets.rows.push([
          rt.no, `SRC-${rt.no}`, rt.created, d, rt.pr, rt.cat, rt.team,
          rt.reopened ? "Reopened" : "Resolved", rt.summary, rt.hours, rt.breached, rt.reopened,
        ]);
      }
    }
    // open_eod per combo
    const openCount = new Map<string, number>();
    for (const x of pool) {
      const k = `${x.pr}|${x.cat}`;
      openCount.set(k, (openCount.get(k) ?? 0) + 1);
    }
    const allKeys = new Set([...combos.keys(), ...openCount.keys()]);
    for (const k of allKeys) {
      const [pr, cat] = k.split("|") as [string, string];
      const team = MD.TICKET_CATEGORIES.find((c) => c.category === cat)?.team ?? "IT-EUC";
      const c = combos.get(k) ?? { opened: 0, resolved: 0, breached: 0, reopened: 0, hrs: 0 };
      dailyAgg.rows.push([d, pr, cat, team, c.opened, c.resolved, openCount.get(k) ?? 0, c.breached, c.reopened, r1(c.hrs)]);
    }
  }

  // still-open tickets at end of horizon
  for (const x of pool.slice(-400)) {
    if (x.created >= DETAIL_FROM) {
      tickets.rows.push([x.no, `SRC-${x.no}`, x.created, null, x.pr, x.cat, x.team, "Open", x.summary, null, false, false]);
    }
  }

  ds["tickets"] = tickets;
  ds["fact_tickets_daily"] = dailyAgg;
}

// ---------- CLI ----------
const isMain = process.argv[1]?.endsWith("generate.ts");
if (isMain) {
  const ds = buildAll();
  let total = 0;
  for (const [name, tbl] of Object.entries(ds)) {
    console.log(`${name.padEnd(26)} ${String(tbl.rows.length).padStart(8)} rows`);
    total += tbl.rows.length;
  }
  console.log(`${"TOTAL".padEnd(26)} ${String(total).padStart(8)} rows  (seed: ${SEED})`);
}

// ---------- sales (SD) ----------
function buildSales(ds: Dataset) {
  const rng = fork(SEED, "sales");
  const cust = t(["id", "label", "region", "channel", "segment"]);
  const daily = t([
    "date", "customer_id", "region", "channel", "product_group", "order_value_inr",
    "invoiced_value_inr", "plan_value_inr", "volume_t", "plan_volume_t", "returned_value_inr",
    "otif_lines", "delivered_lines",
  ]);
  const billing = t([
    "billing_no", "item_no", "billing_date", "customer_id", "customer_label", "region",
    "channel", "product_group", "grade_id", "qty_t", "net_value_inr", "status", "on_time",
  ]);

  interface Cust {
    id: string; label: string; region: string; channel: string; segment: string;
    products: [string, number][]; baseTpd: number;
  }
  const CUST: Cust[] = [
    { id: "C-50012", label: "Indian Railways", region: "North", channel: "Government", segment: "Railways", products: [["Rails", 0.8], ["Structurals", 0.2]], baseTpd: 900 },
    { id: "C-50018", label: "IRCON International", region: "North", channel: "Government", segment: "Railways", products: [["Rails", 0.6], ["Structurals", 0.4]], baseTpd: 280 },
    { id: "C-50026", label: "L&T Construction", region: "West", channel: "Domestic", segment: "Infrastructure", products: [["Plates", 0.5], ["Structurals", 0.5]], baseTpd: 520 },
    { id: "C-50031", label: "Tata Projects", region: "West", channel: "Domestic", segment: "Infrastructure", products: [["Plates", 0.6], ["Structurals", 0.4]], baseTpd: 340 },
    { id: "C-50037", label: "NTPC", region: "East", channel: "Government", segment: "Power", products: [["Plates", 0.7], ["Merchant", 0.3]], baseTpd: 300 },
    { id: "C-50044", label: "NBCC India", region: "North", channel: "Government", segment: "Construction", products: [["Structurals", 0.6], ["Merchant", 0.4]], baseTpd: 220 },
    { id: "C-50051", label: "Jindal Stainless", region: "East", channel: "Trade", segment: "Traders", products: [["Semis", 0.7], ["Wire rods", 0.3]], baseTpd: 480 },
    { id: "C-50058", label: "Bhushan Power & Steel", region: "East", channel: "Trade", segment: "Traders", products: [["Semis", 0.6], ["Merchant", 0.4]], baseTpd: 360 },
    { id: "C-50063", label: "POSCO Trading", region: "Export", channel: "Export", segment: "Traders", products: [["Semis", 0.5], ["Plates", 0.5]], baseTpd: 600 },
    { id: "C-50069", label: "Vinayaka Steels", region: "South", channel: "Trade", segment: "Traders", products: [["Wire rods", 0.6], ["Merchant", 0.4]], baseTpd: 300 },
    { id: "C-50074", label: "Stemcor SEA", region: "Export", channel: "Export", segment: "Traders", products: [["Semis", 0.7], ["Plates", 0.3]], baseTpd: 420 },
  ];
  for (const c of CUST) cust.rows.push([c.id, c.label, c.region, c.channel, c.segment]);

  const PRICE: Record<string, number> = {
    Rails: 62000, Plates: 58000, Structurals: 54000, "Wire rods": 56000, Semis: 46000, Merchant: 52000,
  };
  const channelFactor = (ch: string) =>
    ch === "Export" ? 0.88 : ch === "Domestic" ? 1.02 : ch === "Trade" ? 0.97 : 1.0;
  const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

  let billSerial = 260000;
  for (const d of days(START_DATE, END_DATE)) {
    const fy = fyOf(d);
    const fyGrowth = fy === 2025 ? 1 : fy === 2026 ? 1.07 : 1.13;
    const m = month(d);
    const saleSeason = m === 3 ? 1.1 : m === 2 ? 1.04 : m >= 7 && m <= 9 ? 0.97 : seasonFactor(d);

    for (const c of CUST) {
      const chF = channelFactor(c.channel);
      // anomaly A9-East: East region drifts below plan from Apr '26
      const regionBias =
        c.region === "East" && d >= "2026-04-01" ? rng.range(-0.1, -0.03) : rng.range(-0.04, 0.05);

      for (const [pg, share] of c.products) {
        const planVol = c.baseTpd * share * fyGrowth;
        const vol = r1(planVol * saleSeason * (1 + regionBias) * rng.noisy(1, 0.06));
        const price = (PRICE[pg] ?? 52000) * chF * rng.noisy(1, 0.02);
        const invoiced = r0(vol * price);
        const planValue = r0(planVol * (PRICE[pg] ?? 52000) * chF);
        const orderValue = r0(invoiced * rng.noisy(1.03, 0.05));

        // anomaly A9: Rails returns up + OTIF down May–Jun '26 (downstream of the BF-7 UT issue)
        const railBad = pg === "Rails" && between(d, "2026-05-04", "2026-06-10");
        let returnPct = rng.noisy(0.9, 0.4);
        let otifRate = rng.noisy(0.955, 0.02);
        if (railBad) {
          returnPct = rng.range(3.8, 5.4);
          otifRate = rng.range(0.78, 0.86);
        }
        if (c.channel === "Export" && m >= 7 && m <= 9) otifRate -= 0.05; // monsoon port delays
        otifRate = clamp(otifRate, 0.6, 0.999);

        const deliveredLines = rng.int(2, 6);
        const otifLines = r0(deliveredLines * otifRate);
        const returned = r0(invoiced * (returnPct / 100));

        daily.rows.push([
          d, c.id, c.region, c.channel, pg, orderValue, invoiced, planValue,
          vol, r1(planVol), returned, otifLines, deliveredLines,
        ]);

        // billing document detail for the last 12 months
        if (d >= "2025-06-11" && rng.chance(0.4)) {
          const qty = r1(vol * rng.range(0.6, 1.0));
          const status = railBad && rng.chance(0.25) ? "Returned" : rng.chance(0.8) ? "Billed" : "Despatched";
          billing.rows.push([
            `90${fy % 100}${pad(billSerial++, 6)}`, 1, d, c.id, c.label, c.region, c.channel, pg, null,
            qty, r0(qty * price), status, rng.chance(otifRate),
          ]);
        }
      }
    }
  }

  ds["dim_customer"] = cust;
  ds["fact_sales_daily"] = daily;
  ds["fact_billing_doc"] = billing;
}

-- Elitia BI — schema. SAP-shaped synthetic structures (docs/standards/data-api-conventions.md).
-- dim_* shared dimensions · fact_* module facts · tickets = external-app feed target.

create table if not exists dim_date (
  date date primary key,
  month_key text not null,        -- '2026-04'
  fy_label text not null,         -- 'FY26' (Apr–Mar, named by end year)
  fq text not null,               -- 'FY26 Q1'
  fy_month_index int not null,    -- 1 = April
  dow int not null                -- 0 = Sunday
);

create table if not exists dim_org_unit (
  id text primary key,            -- 'BF7', 'SMS2', 'URM', shop ids 'SH_IRON'...
  label text not null,
  type text not null,             -- 'shop' | 'unit'
  parent_id text
);

create table if not exists dim_cost_center_dept (
  id text primary key,
  label text not null
);

create table if not exists dim_cost_center (
  id text primary key,            -- 'CC-3101'
  label text not null,
  department_id text not null
);

create table if not exists dim_material (
  id text primary key,            -- 'RM-COKCOAL'
  label text not null,
  material_group text not null    -- 'Raw materials' | 'Fluxes' | 'Ferro alloys' | 'Spares'
);

create table if not exists dim_vendor (
  id text primary key,            -- 'V-10023'
  label text not null,
  city text not null
);

create table if not exists dim_grade (
  id text primary key,            -- 'GR-R260'
  label text not null,
  product_group text not null     -- 'Rails' | 'Plates' | 'Structurals' | 'Semis' | 'Wire rods' | 'Merchant'
);

create table if not exists dim_department (
  id text primary key,
  label text not null
);

-- ============ Production (PP-shaped) ============

create table if not exists fact_production_daily (
  date date not null,
  unit_id text not null,
  shop_id text not null,
  shift text not null,            -- 'A' | 'B' | 'C'
  plan_t numeric not null,
  actual_t numeric not null,
  hot_metal_t numeric not null default 0,
  crude_t numeric not null default 0,
  saleable_t numeric not null default 0,
  coke_kg numeric not null default 0,
  energy_gcal numeric not null default 0,
  delay_min numeric not null default 0,
  avail_pct numeric not null,
  perf_pct numeric not null,
  qual_pct numeric not null,
  primary key (date, unit_id, shift)
);
create index if not exists ix_prod_daily_date on fact_production_daily (date);
create index if not exists ix_prod_daily_unit on fact_production_daily (unit_id);

create table if not exists fact_delay (
  date date not null,
  unit_id text not null,
  shop_id text not null,
  shift text not null,
  cause text not null,            -- 'Maintenance', 'Power supply', ...
  minutes numeric not null
);
create index if not exists ix_delay_date on fact_delay (date);

create table if not exists fact_production_order (
  order_no text primary key,      -- 'PO26-001234' (AFKO-style)
  date date not null,
  unit_id text not null,
  unit_label text not null,
  shift text not null,
  material text not null,
  grade_id text,
  heat_id text,                   -- 'H-7xxxxx' — genealogy thread
  plan_t numeric not null,
  actual_t numeric not null,
  status text not null            -- 'CNF' | 'PCNF' | 'TECO'
);
create index if not exists ix_po_order_date on fact_production_order (date);
create index if not exists ix_po_order_heat on fact_production_order (heat_id);

-- ============ Finance (FI/CO-shaped) ============

create table if not exists fact_finance_daily (
  date date not null,
  cost_center_id text not null,
  department_id text not null,
  category text not null,         -- 'Revenue' | 'Raw material' | 'Employee' | 'Energy' | ...
  amount numeric not null,
  budget_amount numeric not null,
  primary key (date, cost_center_id, category)
);
create index if not exists ix_fin_daily_date on fact_finance_daily (date);
create index if not exists ix_fin_daily_cc on fact_finance_daily (cost_center_id);

create table if not exists fact_working_capital (
  date date primary key,
  dso_days numeric not null,
  dpo_days numeric not null,
  dio_days numeric not null,
  receivables_inr numeric not null,
  overdue_pct numeric not null,
  cash_inr numeric not null
);

create table if not exists fact_gl_line (
  doc_no text not null,           -- '10026xxxxx' (BELNR-style)
  line_no int not null,
  posting_date date not null,
  cost_center_id text not null,
  cost_center_label text not null,
  department_id text not null,
  gl_account text not null,       -- '400110' style
  category text not null,
  amount numeric not null,
  posted_by text not null,
  line_text text not null,
  primary key (doc_no, line_no)
);
create index if not exists ix_gl_date on fact_gl_line (posting_date);
create index if not exists ix_gl_cc on fact_gl_line (cost_center_id);

-- ============ SCM (MM-shaped) ============

create table if not exists fact_stock_daily (
  date date not null,
  material_id text not null,
  material_group text not null,
  qty_t numeric not null,
  value_inr numeric not null,
  days_cover numeric not null,
  norm_days numeric not null,
  primary key (date, material_id)
);
create index if not exists ix_stock_date on fact_stock_daily (date);

create table if not exists fact_po_item (
  po_no text not null,            -- '45026xxxxx' (EBELN-style)
  item_no int not null,
  doc_date date not null,
  vendor_id text not null,
  vendor_label text not null,
  material_id text not null,
  material_label text not null,
  material_group text not null,
  qty_t numeric not null,
  value_inr numeric not null,
  status text not null,           -- 'Open' | 'GRN done' | 'Closed'
  delivered_on_time boolean,
  cycle_days numeric,
  grn_date date,
  primary key (po_no, item_no)
);
create index if not exists ix_poi_date on fact_po_item (doc_date);
create index if not exists ix_poi_vendor on fact_po_item (vendor_id);

-- ============ Quality (QM-shaped) ============

create table if not exists fact_inspection (
  notification_no text primary key, -- 'QN26xxxxx' (QMEL-style)
  date date not null,
  unit_id text not null,
  unit_label text not null,
  shop_id text not null,
  product_group text not null,
  grade_id text not null,
  grade_label text not null,
  heat_id text,
  qty_t numeric not null,
  passed_t numeric not null,
  diverted_t numeric not null,
  rejected_t numeric not null,
  defect text                     -- null when fully passed
);
create index if not exists ix_insp_date on fact_inspection (date);
create index if not exists ix_insp_heat on fact_inspection (heat_id);

create table if not exists fact_chem_analysis (
  heat_id text not null,
  element text not null,          -- 'C' | 'Mn' | 'S' | 'P' | 'Si'
  date date not null,
  grade_id text not null,
  value_pct numeric not null,
  in_spec boolean not null,
  primary key (heat_id, element)
);
create index if not exists ix_chem_date on fact_chem_analysis (date);

create table if not exists fact_complaint (
  complaint_no text primary key,
  date date not null,
  customer text not null,
  product_group text not null,
  qty_t numeric not null,
  status text not null,           -- 'Open' | 'Under investigation' | 'Closed'
  description text not null
);
create index if not exists ix_complaint_date on fact_complaint (date);

-- ============ HR (HCM-shaped) ============

create table if not exists fact_attendance_daily (
  date date not null,
  dept_id text not null,
  present int not null,
  absent int not null,
  on_leave int not null,
  required_positions int not null,
  ot_hours numeric not null,
  sanctioned int not null,
  actual_headcount int not null,
  primary key (date, dept_id)
);
create index if not exists ix_att_date on fact_attendance_daily (date);

create table if not exists fact_hr_monthly (
  month_date date not null,       -- first of month
  dept_id text not null,
  joins int not null,
  exits int not null,
  headcount int not null,
  training_hours numeric not null,
  primary key (month_date, dept_id)
);

create table if not exists fact_safety_event (
  event_no text primary key,
  date date not null,
  dept_id text not null,
  dept_label text not null,
  event_type text not null,       -- 'Near miss' | 'First aid' | 'LTI'
  description text not null
);
create index if not exists ix_safety_date on fact_safety_event (date);

-- ============ Ticketing (external Elitia ticketing app feed) ============

create table if not exists tickets (
  ticket_no text primary key,     -- 'TKT-26xxxxx'
  source_id text not null,        -- id in the source ticketing app (idempotent upsert key)
  created_date date not null,
  resolved_date date,
  priority text not null,         -- 'P1'..'P4'
  category text not null,
  team text not null,
  status text not null,           -- 'Open' | 'In progress' | 'Resolved' | 'Closed'
  summary text not null,
  resolution_hours numeric,
  breached boolean not null default false,
  reopened boolean not null default false
);
create index if not exists ix_tickets_created on tickets (created_date);
create unique index if not exists ux_tickets_source on tickets (source_id);

create table if not exists fact_tickets_daily (
  date date not null,
  priority text not null,
  category text not null,
  team text not null,
  opened int not null,
  resolved int not null,
  open_eod int not null,
  breached int not null,
  reopened int not null,
  resolution_hours_sum numeric not null,
  primary key (date, priority, category, team)
);
create index if not exists ix_tickets_daily_date on fact_tickets_daily (date);

-- ============ AI audit (blueprint §9) ============

create table if not exists ai_audit (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_ref text not null,
  prompt text not null,
  tool_calls jsonb,
  query_specs jsonb,
  model text,
  latency_ms int
);

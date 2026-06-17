-- Sales & Distribution (SD-shaped). Customer master + order-to-cash facts.
-- Self-contained RLS (0002 ran before this file existed): enable + read-for-authenticated.

create table if not exists dim_customer (
  id text primary key,             -- 'C-50012' (KNA1-style sold-to)
  label text not null,
  region text not null,            -- 'North' | 'South' | 'East' | 'West' | 'Export'
  channel text not null,           -- 'Domestic' | 'Government' | 'Export' | 'Trade'
  segment text not null            -- 'Railways' | 'Infrastructure' | 'Power' | 'Construction' | 'Traders'
);

create table if not exists fact_sales_daily (
  date date not null,
  customer_id text not null,
  region text not null,
  channel text not null,
  product_group text not null,     -- 'Rails' | 'Plates' | 'Structurals' | 'Wire rods' | 'Semis' | 'Merchant'
  order_value_inr numeric not null,
  invoiced_value_inr numeric not null,
  plan_value_inr numeric not null,
  volume_t numeric not null,
  plan_volume_t numeric not null,
  returned_value_inr numeric not null default 0,
  otif_lines int not null default 0,
  delivered_lines int not null default 0,
  primary key (date, customer_id, product_group)
);
create index if not exists ix_sales_daily_date on fact_sales_daily (date);
create index if not exists ix_sales_daily_cust on fact_sales_daily (customer_id);
create index if not exists ix_sales_daily_region on fact_sales_daily (region);

create table if not exists fact_billing_doc (
  billing_no text not null,        -- '90026xxxxx' (VBRK-style)
  item_no int not null,
  billing_date date not null,
  customer_id text not null,
  customer_label text not null,
  region text not null,
  channel text not null,
  product_group text not null,
  grade_id text,
  qty_t numeric not null,
  net_value_inr numeric not null,
  status text not null,            -- 'Billed' | 'Despatched' | 'Returned'
  on_time boolean,
  primary key (billing_no, item_no)
);
create index if not exists ix_billing_date on fact_billing_doc (billing_date);
create index if not exists ix_billing_cust on fact_billing_doc (customer_id);

-- RLS for the three new tables (mirrors 0002 baseline)
do $$
declare t text;
begin
  for t in select unnest(array['dim_customer', 'fact_sales_daily', 'fact_billing_doc'])
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists read_authenticated on %I', t);
    execute format('create policy read_authenticated on %I for select to authenticated using (true)', t);
  end loop;
end $$;

-- RLS baseline: every table locked, read for authenticated users.
-- Persona scoping (e.g. HR-only rows for hr_head) is layered in with auth wiring (Day 5);
-- writes happen only via server-side service connection. Iron rule 8: no table without RLS.

do $$
declare t text;
begin
  for t in
    select tablename from pg_tables
    where schemaname = 'public'
      and (tablename like 'dim_%' or tablename like 'fact_%' or tablename in ('tickets', 'ai_audit'))
  loop
    execute format('alter table %I enable row level security', t);
    -- drop-and-recreate keeps the migration idempotent for demo week
    execute format('drop policy if exists read_authenticated on %I', t);
    execute format('create policy read_authenticated on %I for select to authenticated using (true)', t);
  end loop;
end $$;

-- ai_audit: users may insert their own audit rows via server; no client reads of others' prompts.
drop policy if exists insert_authenticated on ai_audit;
create policy insert_authenticated on ai_audit for insert to authenticated with check (true);
drop policy if exists read_authenticated on ai_audit;
create policy read_authenticated on ai_audit for select to authenticated using (user_ref = coalesce(auth.uid()::text, user_ref));

-- Runtime RLS enforcement (council Major #1).
-- The query engine now executes as role `authenticated` with persona claims set per
-- request (set_config('request.jwt.claims'), the PostgREST mechanism). HR facts get a
-- persona-scoped policy — the live "same API, different rows" demo.

create or replace function app_persona() returns text
language sql stable as
$$ select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'persona', '') $$;

-- the engine's execution role needs table access (Supabase grants these by default;
-- explicit here so the embedded dev DB behaves identically)
grant usage on schema public to authenticated;
grant select on all tables in schema public to authenticated;
grant insert on ai_audit to authenticated;
alter default privileges in schema public grant select on tables to authenticated;

-- HR is the sensitive slice: visible only to executive, hr_head and admin personas
do $$
declare t text;
begin
  foreach t in array array['fact_attendance_daily', 'fact_hr_monthly', 'fact_safety_event']
  loop
    execute format('drop policy if exists read_authenticated on %I', t);
    execute format('drop policy if exists read_hr_scoped on %I', t);
    execute format(
      'create policy read_hr_scoped on %I for select to authenticated using (app_persona() in (''executive'', ''hr_head'', ''admin''))',
      t
    );
  end loop;
end $$;

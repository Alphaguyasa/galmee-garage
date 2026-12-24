-- gr_promises: the day (and hour) a car was promised for. Customers are told "tomorrow afternoon" and nobody writes it down:
-- the garage does not see which car is due today, and the customer calls to ask.
--
-- * One row for a job while it is worked on. Saying another day replaces it and keeps the day before with who said it.
--   Nothing given takes it off. Any role in the garage may promise.
-- * The customer sees it behind the status link: the same rule as for the job itself (gr_job_cards_public), three columns only.
-- * No existing table or function changes.

create table public.gr_job_promises (
  job_id uuid primary key,
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  ready_on date not null,
  ready_time time,
  earlier jsonb not null default '[]',
  set_by uuid default auth.uid(),
  set_by_name text,
  set_at timestamptz not null default now(),
  foreign key (tenant_id, job_id) references public.gr_job_cards(tenant_id, id) on delete cascade
);
create index gr_job_promises_job_idx on public.gr_job_promises (tenant_id, job_id);
create index gr_job_promises_day_idx on public.gr_job_promises (tenant_id, ready_on);
alter table public.gr_job_promises enable row level security;
revoke all on public.gr_job_promises from anon, authenticated;
grant select on public.gr_job_promises to authenticated;
create policy gr_job_promises_sel on public.gr_job_promises for select to authenticated using (tenant_id = (select private.current_tenant()));
-- Read through gr_job_cards, so what anon sees there (one job of a live link, not cancelled) decides here too.
grant select (job_id, ready_on, ready_time) on public.gr_job_promises to anon;
create policy gr_job_promises_public on public.gr_job_promises for select to anon using (job_id in (select j.id from public.gr_job_cards j));

create function private.gr_promise(p_job uuid, p_on date, p_time time)
returns void language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_status text;
  v_today date := (now() at time zone 'Africa/Addis_Ababa')::date;
begin
  select status into v_status from gr_job_cards where id = p_job and tenant_id = v_tenant for update;
  if not found then raise exception 'job_not_found'; end if;
  if v_status not in ('open', 'in_progress', 'waiting_parts') then raise exception 'job_closed'; end if;
  if p_on is null then
    delete from gr_job_promises where job_id = p_job;
    return;
  end if;
  if p_on < v_today or p_on > v_today + 365 then raise exception 'bad_date'; end if;
  insert into gr_job_promises as x (job_id, tenant_id, ready_on, ready_time, set_by, set_by_name)
  values (p_job, v_tenant, p_on, p_time, auth.uid(), (select full_name from profiles where user_id = auth.uid()))
  on conflict (job_id) do update set
    earlier = case when (x.ready_on, x.ready_time) is not distinct from (excluded.ready_on, excluded.ready_time) then x.earlier
                   else x.earlier || jsonb_strip_nulls(jsonb_build_object('on', x.ready_on, 'time', x.ready_time, 'by', x.set_by_name, 'at', x.set_at)) end,
    ready_on = excluded.ready_on, ready_time = excluded.ready_time, set_by = excluded.set_by, set_by_name = excluded.set_by_name, set_at = now();
end $$;
create function public.gr_promise(p_job uuid, p_on date, p_time time)
returns void language sql security invoker set search_path = public, private as $$ select private.gr_promise(p_job, p_on, p_time) $$;
revoke all on function private.gr_promise(uuid, date, time), public.gr_promise(uuid, date, time) from public, anon;
grant execute on function private.gr_promise(uuid, date, time), public.gr_promise(uuid, date, time) to authenticated;

do $$
begin
  if to_regprocedure('private.apply_write_locks()') is not null then perform private.apply_write_locks(); end if;
  if to_regprocedure('private.apply_hold_policies()') is not null then perform private.apply_hold_policies(); end if;
end $$;

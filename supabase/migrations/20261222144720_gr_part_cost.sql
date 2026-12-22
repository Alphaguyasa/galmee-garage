-- gr_part_cost: the buying cost of a part is kept on the job line it went out on.
-- Until now the parts margin used the part's cost of today, so a later price rise changed old jobs.
--
-- * gr_job_parts.unit_cost is filled by a trigger from items.cost when the line is written (gr_add_part and the
--   demo loader need no change). Lines written before this stay null: their real cost is not known, and the app
--   goes on showing today's cost for them, as now.
-- * gr_set_part_cost(line, cost): owner or manager, for a part bought outside for that job at another price.
--   Allowed after hand-over too (the supplier's bill often comes later); not on a removed line or a cancelled job.

alter table public.gr_job_parts
  add column unit_cost numeric(12,2) check (unit_cost >= 0),
  add column cost_set_by uuid,
  add column cost_set_at timestamptz;

create function private.gr_job_parts_cost() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.unit_cost is null then
    select nullif(i.cost, 0) into new.unit_cost from public.items i where i.id = new.item_id and i.tenant_id = new.tenant_id;
  end if;
  return new;
end $$;
revoke all on function private.gr_job_parts_cost() from public, anon, authenticated;
create trigger gr_job_parts_cost before insert on public.gr_job_parts
  for each row execute function private.gr_job_parts_cost();

create function private.gr_set_part_cost(p_part uuid, p_cost numeric) returns void
language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_line gr_job_parts%rowtype;
begin
  if private.current_app_role() not in ('owner', 'manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if p_cost is null or p_cost < 0 or p_cost > 100000000 then raise exception 'bad_amount'; end if;
  select * into v_line from gr_job_parts where id = p_part and tenant_id = v_tenant for update;
  if not found then raise exception 'part_not_found'; end if;
  if v_line.reversed_at is not null then raise exception 'already_reversed'; end if;
  if exists (select 1 from gr_job_cards where id = v_line.job_id and tenant_id = v_tenant and status = 'cancelled') then
    raise exception 'job_closed';
  end if;
  update gr_job_parts set unit_cost = round(p_cost, 2), cost_set_by = auth.uid(), cost_set_at = now() where id = p_part;
end $$;
revoke all on function private.gr_set_part_cost(uuid, numeric) from public, anon;
grant execute on function private.gr_set_part_cost(uuid, numeric) to authenticated;

create function public.gr_set_part_cost(p_part uuid, p_cost numeric) returns void
language sql security invoker set search_path = public, private as $$ select private.gr_set_part_cost(p_part, p_cost) $$;
revoke all on function public.gr_set_part_cost(uuid, numeric) from public, anon;
grant execute on function public.gr_set_part_cost(uuid, numeric) to authenticated;

-- Service reminders by km: compare the next service km with the car's newest odometer
-- reading from any job card (open jobs too, not cancelled), not with the reading of the
-- last service itself (which is always next_km - every_km, so km reminders never fired
-- for intervals above 500 km). The view keeps its columns and adds current_km at the end.

create or replace view public.gr_service_due with (security_invoker = true) as
select p.id as plan_id, p.tenant_id, p.vehicle_id, v.plate, v.customer_id, c.name as customer_name, c.phone,
       p.every_km, p.every_months, p.reminded_key, p.reminded_at,
       j.odometer_km as last_km, (j.delivered_at at time zone 'Africa/Addis_Ababa')::date as last_date,
       case when p.every_km is not null and j.odometer_km is not null then j.odometer_km + p.every_km end as next_km,
       case when p.every_months is not null and j.delivered_at is not null
            then ((j.delivered_at at time zone 'Africa/Addis_Ababa')::date + make_interval(months => p.every_months))::date end as next_date,
       k.current_km
from public.gr_service_plans p
join public.gr_vehicles v on v.tenant_id = p.tenant_id and v.id = p.vehicle_id
left join public.customers c on c.id = v.customer_id
left join lateral (
  select jc.odometer_km, jc.delivered_at
  from public.gr_job_cards jc
  where jc.tenant_id = p.tenant_id and jc.vehicle_id = p.vehicle_id and jc.status = 'delivered'
  order by jc.delivered_at desc nulls last
  limit 1
) j on true
left join lateral (
  select max(jc.odometer_km) as current_km
  from public.gr_job_cards jc
  where jc.tenant_id = p.tenant_id and jc.vehicle_id = p.vehicle_id and jc.status <> 'cancelled'
) k on true;

revoke all on public.gr_service_due from anon;
grant select on public.gr_service_due to authenticated;

create or replace function private.gr_queue_service_reminders(p_days integer)
returns integer
language plpgsql
security definer
set search_path = public, private
as $f$
declare
  v_tenant uuid := private.current_tenant();
  v_role text := private.current_app_role();
  v_name text;
  v_count integer := 0;
  r record;
  v_key text;
begin
  if v_tenant is null then raise exception 'not_in_tenant'; end if;
  if v_role not in ('owner','manager') then raise exception 'forbidden'; end if;
  if p_days is null or p_days < 0 or p_days > 60 then raise exception 'bad_days'; end if;
  select name into v_name from tenants where id = v_tenant;

  for r in
    select d.* from gr_service_due d
    where d.tenant_id = v_tenant and d.phone is not null and length(trim(d.phone)) > 0
      and (d.next_date <= (now() at time zone 'Africa/Addis_Ababa')::date + p_days
           or (d.next_km is not null and d.current_km is not null and d.current_km >= d.next_km - 500))
  loop
    v_key := coalesce(r.next_date::text, '') || '/' || coalesce(r.next_km::text, '');
    continue when r.reminded_key is not distinct from v_key;
    insert into notifications(tenant_id, channel, to_addr, body)
    values (v_tenant, 'sms', r.phone,
            format('%s: መኪናዎ %s የአገልግሎት (ሰርቪስ) ጊዜ ደርሷል።%s', v_name, r.plate,
                   case when r.next_date is not null then format(' ቀን: %s', to_char(r.next_date, 'DD/MM/YYYY')) else '' end));
    update gr_service_plans set reminded_key = v_key, reminded_at = now(), updated_at = now() where id = r.plan_id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$f$;
revoke all on function private.gr_queue_service_reminders(integer) from public, anon;
grant execute on function private.gr_queue_service_reminders(integer) to authenticated;

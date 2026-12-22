-- Run after pending/20261209170000_gr_service_due_current_km.sql (same rolled-back block).
-- Uses the garage demo owner and makes its own car: served at 10,000 km (every 5,000 km), then
-- an open job at 14,600 km. Expected: RESULTS: current_km=14600 next_km=15000 queued=1 again=0 cancelled_ignored=t
do $t$
declare ta uuid; uo uuid; cu uuid; v uuid; r text := ''; d record; n int;
begin
  select id into ta from public.tenants where name = 'Galmee Garage Demo';
  select user_id into uo from public.profiles where tenant_id = ta and role = 'owner' limit 1;
  insert into public.customers(tenant_id, name, phone) values (ta, 'Test Driver', '0911000077') returning id into cu;
  insert into public.gr_vehicles(tenant_id, plate, customer_id) values (ta, 'TEST-99999', cu) returning id into v;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint, odometer_km, status, delivered_at)
    values (ta, 900001, v, cu, 'Service', 10000, 'delivered', now() - interval '20 days'),
           (ta, 900002, v, cu, 'Brakes', 14600, 'open', null),
           (ta, 900003, v, cu, 'Typo', 99999, 'cancelled', null);
  insert into public.gr_service_plans(tenant_id, vehicle_id, every_km) values (ta, v, 5000);

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  select * into d from public.gr_service_due where vehicle_id = v;
  r := r || 'current_km=' || d.current_km || ' next_km=' || d.next_km || ' ';
  n := public.gr_queue_service_reminders(7);
  r := r || 'queued=' || n || ' ';
  n := public.gr_queue_service_reminders(7);
  r := r || 'again=' || n || ' ';
  r := r || 'cancelled_ignored=' || (d.current_km <> 99999);
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

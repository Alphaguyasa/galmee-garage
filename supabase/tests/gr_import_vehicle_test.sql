-- Run after pending/20261213213000_gr_import_vehicle.sql (same rolled-back block).
-- Expected: RESULTS: first=added again=exists spaced=exists owner_by_phone=true make=Toyota bad_plate=ok bad_phone=ok
--   bad_year=ok no_name=ok staff=denied other_garage=added demo_untouched=true anon=denied
do $t$
declare ta uuid; tb uuid; uo uuid; ub uuid; cu uuid; r text := ''; s text; n int;
begin
  select id into ta from public.tenants where name = 'Galmee Garage Demo';
  select user_id into uo from public.profiles where tenant_id = ta and role = 'owner' limit 1;
  select p.tenant_id, p.user_id into tb, ub from public.profiles p where p.tenant_id <> ta and p.role = 'owner' limit 1;
  insert into public.customers(tenant_id, name, phone) values (ta, 'Import Tester', '0911000088') returning id into cu;

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  r := r || 'first=' || public.gr_import_vehicle('AA 3-B12345', 'Someone Else', '0911000088', 'Toyota', 'Vitz', 2012, 'White') || ' ';
  r := r || 'again=' || public.gr_import_vehicle('AA 3-B12345', 'Someone Else') || ' ';
  r := r || 'spaced=' || public.gr_import_vehicle('aa3b12345', 'Someone Else') || ' ';
  r := r || 'owner_by_phone=' || exists (select 1 from public.gr_vehicles where plate_key = 'AA3B12345' and customer_id = cu) || ' ';
  select make into s from public.gr_vehicles where plate_key = 'AA3B12345';
  r := r || 'make=' || s || ' ';
  begin perform public.gr_import_vehicle('-', 'Abebe Kebede'); r := r || 'bad_plate=FAIL ';
  exception when others then r := r || 'bad_plate=' || case when sqlerrm = 'bad_plate' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_import_vehicle('3-A11111', 'Abebe Kebede', '12345'); r := r || 'bad_phone=FAIL ';
  exception when others then r := r || 'bad_phone=' || case when sqlerrm = 'bad_phone' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_import_vehicle('3-A11111', 'Abebe Kebede', null, null, null, 1800); r := r || 'bad_year=FAIL ';
  exception when others then r := r || 'bad_year=' || case when sqlerrm = 'bad_year' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_import_vehicle('3-A11111', ' '); r := r || 'no_name=FAIL ';
  exception when others then r := r || 'no_name=' || case when sqlerrm = 'customer_required' then 'ok' else sqlerrm end || ' '; end;
  reset role;

  -- staff of the same garage
  update public.profiles set role = 'staff' where user_id = uo and tenant_id = ta;
  set local role authenticated;
  begin perform public.gr_import_vehicle('3-A22222', 'Abebe Kebede'); r := r || 'staff=FAIL ';
  exception when insufficient_privilege then r := r || 'staff=denied '; end;
  reset role;
  update public.profiles set role = 'owner' where user_id = uo and tenant_id = ta;

  -- another garage's owner: same plate goes into their own garage only
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  r := r || 'other_garage=' || public.gr_import_vehicle('AA 3-B12345', 'Other Owner') || ' ';
  reset role;
  select count(*) into n from public.gr_vehicles where tenant_id = ta and plate_key = 'AA3B12345';
  r := r || 'demo_untouched=' || (n = 1 and (select customer_id from public.gr_vehicles where tenant_id = ta and plate_key = 'AA3B12345') = cu) || ' ';

  set local role anon;
  begin perform public.gr_import_vehicle('3-A33333', 'Abebe Kebede'); r := r || 'anon=FAIL';
  exception when insufficient_privilege then r := r || 'anon=denied'; end;
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

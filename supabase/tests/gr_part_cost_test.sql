-- Run after ../20261222190000_gr_part_cost.sql in the same rolled-back block. Every check must say ok (11 checks).
do $t$
declare ta uuid; tb uuid; ua uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  j uuid; j2 uuid; jb uuid; it uuid; r text := ''; x uuid; y uuid; n int; c numeric; p text;
begin
  -- two made-up garages: owner + staff in A, owner in B (rolled back with everything else)
  insert into auth.users(id, aud, role, email) values (ua,'authenticated','authenticated',ua||'@example.invalid'),(us,'authenticated','authenticated',us||'@example.invalid'),(ub,'authenticated','authenticated',ub||'@example.invalid');
  insert into public.tenants(name, vertical) values ('Test garage A','garage') returning id into ta;
  insert into public.tenants(name, vertical) values ('Test garage B','garage') returning id into tb;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (ua, ta, 'Test Owner','owner'),(us, ta, 'Test Staff','staff'),(ub, tb, 'Other Owner','owner');
  insert into public.items(tenant_id, name_en, unit, price, cost) values (ta,'Test pads','pc',1800,1200) returning id into it;
  insert into public.stock_batches(tenant_id, item_id, qty) values (ta, it, 10);
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  jb := public.gr_open_job('TEST 9', 'Other job', p_customer_name => 'Other Customer');
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  j := public.gr_open_job('TEST 1', 'Brake noise', p_customer_name => 'Test Customer');
  j2 := public.gr_open_job('TEST 2', 'Oil leak', p_customer_name => 'Test Customer 2');
  x := public.gr_add_part(j, it, 1);
  select unit_cost into c from public.gr_job_parts where id = x; r := r || 'kept=' || case when c = 1200 then 'ok' else 'FAIL' end || ' ';
  reset role; update public.items set cost = 1500 where id = it; set local role authenticated;
  select unit_cost into c from public.gr_job_parts where id = x; r := r || 'later_price=' || case when c = 1200 then 'ok' else 'FAIL' end || ' ';
  perform public.gr_set_part_cost(x, 1350.555);
  select unit_cost into c from public.gr_job_parts where id = x; r := r || 'set=' || case when c = 1350.56 and exists (select 1 from public.gr_job_parts where id = x and cost_set_by = ua) then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_set_part_cost(x, -1); r := r || 'negative=FAIL '; exception when others then r := r || 'negative=' || case sqlerrm when 'bad_amount' then 'ok' else sqlerrm end || ' '; end;
  begin update public.gr_job_parts set unit_cost = 1 where id = x; get diagnostics n = row_count; r := r || 'direct=' || case when n = 0 then 'ok' else 'FAIL' end || ' '; exception when others then r := r || 'direct=ok '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role','authenticated')::text, true);
  begin perform public.gr_set_part_cost(x, 1); r := r || 'staff=FAIL '; exception when others then r := r || 'staff=' || case sqlerrm when 'not_allowed' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  begin perform public.gr_set_part_cost(x, 1); r := r || 'other=FAIL '; exception when others then r := r || 'other=' || case sqlerrm when 'part_not_found' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  perform public.gr_pay_job(j, 1800); perform public.gr_set_status(j, 'ready'); perform public.gr_set_status(j, 'delivered');
  perform public.gr_set_part_cost(x, 1400); r := r || 'after_handover=ok ';
  reset role; update public.items set cost = 0 where id = it; set local role authenticated;
  y := public.gr_add_part(j2, it, 1);
  select unit_cost into c from public.gr_job_parts where id = y; r := r || 'unknown_cost=' || case when c is null then 'ok' else 'FAIL' end || ' ';
  perform public.gr_reverse_part(y);
  begin perform public.gr_set_part_cost(y, 1); r := r || 'removed=FAIL '; exception when others then r := r || 'removed=' || case sqlerrm when 'already_reversed' then 'ok' else sqlerrm end || ' '; end;
  reset role; set local role anon;
  begin perform public.gr_set_part_cost(x, 1); r := r || 'anon=FAIL '; exception when others then r := r || 'anon=ok '; end;
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

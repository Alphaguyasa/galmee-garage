-- Run after ../20261222191000_gr_approvals.sql in the same rolled-back block. Every check must say ok (18 checks).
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
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role','authenticated')::text, true);
  x := public.gr_log_approval(j, 'Front brake pads', 1800, true, 'By phone, spoke to the owner', ta);
  r := r || 'staff_logs=' || case when exists (select 1 from public.gr_approvals where id = x and status = 'approved' and mode = 'manual' and created_by = us and created_by_name = 'Test Staff' and decided_at is not null) then 'ok' else 'FAIL' end || ' ';
  r := r || 'retry=' || case when public.gr_log_approval(j, 'Front brake pads', 1800, true, 'By phone', ta) = x then 'ok' else 'FAIL' end || ' ';
  y := public.gr_log_approval(j, 'New tyres', 9000, false, 'By phone');
  r := r || 'declined=' || case when (select status from public.gr_approvals where id = y) = 'declined' then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_log_approval(j, 'Pads', 100, true, ' '); r := r || 'no_note=FAIL '; exception when others then r := r || 'no_note=' || case sqlerrm when 'note_required' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_log_approval(j, 'Pads', 0, true, 'By phone'); r := r || 'zero=FAIL '; exception when others then r := r || 'zero=' || case sqlerrm when 'bad_amount' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_log_approval(j, 'Pads', 5, null, 'By phone'); r := r || 'no_answer=FAIL '; exception when others then r := r || 'no_answer=' || case sqlerrm when 'bad_answer' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_log_approval(jb, 'Pads', 5, true, 'By phone'); r := r || 'other_job=FAIL '; exception when others then r := r || 'other_job=' || case sqlerrm when 'job_not_found' then 'ok' else sqlerrm end || ' '; end;
  begin insert into public.gr_approvals(job_id, body, amount, status, note) values (j, 'Forged', 5, 'approved', 'x y'); r := r || 'direct=FAIL '; exception when others then r := r || 'direct=ok '; end;
  begin perform public.gr_cancel_approval(x); r := r || 'staff_cancel=FAIL '; exception when others then r := r || 'staff_cancel=' || case sqlerrm when 'not_allowed' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  declare l1 uuid := public.gr_add_labour(j, 'Fit pads', 500); l2 uuid := public.gr_add_labour(j2, 'Oil', 500); z uuid := public.gr_log_approval(j, 'Again pads', 500, true, 'In person');
  begin
    perform public.gr_link_approval(x, p_labour => l1);
    r := r || 'link=' || case when (select labour_id from public.gr_approvals where id = x) = l1 then 'ok' else 'FAIL' end || ' ';
    begin perform public.gr_link_approval(z, p_labour => l1); r := r || 'line_twice=FAIL '; exception when others then r := r || 'line_twice=' || case sqlerrm when 'line_has_approval' then 'ok' else sqlerrm end || ' '; end;
    begin perform public.gr_link_approval(z, p_labour => l2); r := r || 'wrong_job=FAIL '; exception when others then r := r || 'wrong_job=' || case sqlerrm when 'labour_not_found' then 'ok' else sqlerrm end || ' '; end;
    begin perform public.gr_link_approval(y, p_labour => l1); r := r || 'link_declined=FAIL '; exception when others then r := r || 'link_declined=' || case sqlerrm when 'not_approved' then 'ok' else sqlerrm end || ' '; end;
    perform public.gr_cancel_approval(x); perform public.gr_link_approval(z, p_labour => l1);
    r := r || 'cancel_frees_line=' || case when (select status from public.gr_approvals where id = x) = 'cancelled' then 'ok' else 'FAIL' end || ' ';
  end;
  perform public.gr_set_status(j2, 'ready'); perform public.gr_pay_job(j2, 500); perform public.gr_set_status(j2, 'delivered');
  begin perform public.gr_log_approval(j2, 'Pads', 5, true, 'By phone'); r := r || 'closed=FAIL '; exception when others then r := r || 'closed=' || case sqlerrm when 'job_closed' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  select count(*) into n from public.gr_approvals; r := r || 'other_sees=' || case when n = 0 then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_cancel_approval(y); r := r || 'other_cancel=FAIL '; exception when others then r := r || 'other_cancel=' || case sqlerrm when 'approval_not_found' then 'ok' else sqlerrm end || ' '; end;
  reset role; set local role anon;
  begin select count(*) into n from public.gr_approvals; r := r || 'anon=FAIL '; exception when others then r := r || 'anon=ok '; end;
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

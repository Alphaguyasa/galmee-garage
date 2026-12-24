-- Run after ../20261223081500_gr_money_fixes.sql in the same rolled-back block. Every check must say ok (30 checks).
do $t$
declare ta uuid; tb uuid; ua uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  j uuid; j2 uuid; it uuid; r text := ''; l1 uuid; p1 uuid; p2 uuid; x uuid; v public.gr_job_cards%rowtype; n int; m numeric; d record;
  today date := (now() at time zone 'Africa/Addis_Ababa')::date;
begin
  insert into auth.users(id, aud, role, email) values (ua,'authenticated','authenticated',ua||'@example.invalid'),(us,'authenticated','authenticated',us||'@example.invalid'),(ub,'authenticated','authenticated',ub||'@example.invalid');
  insert into public.tenants(name, vertical) values ('Test garage A','garage') returning id into ta;
  insert into public.tenants(name, vertical) values ('Test garage B','garage') returning id into tb;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (ua, ta, 'Test Owner','owner'),(us, ta, 'Test Staff','staff'),(ub, tb, 'Other Owner','owner');
  insert into public.items(tenant_id, name_en, unit, price, cost) values (ta,'Test pads','pc',1000,700) returning id into it;
  insert into public.stock_batches(tenant_id, item_id, qty) values (ta, it, 10);
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  j := public.gr_open_job('TEST 1', 'Brake noise', p_customer_name => 'Test Customer');
  j2 := public.gr_open_job('TEST 2', 'Oil leak', p_customer_name => 'Test Customer 2');
  perform public.gr_add_part(j, it, 2);
  l1 := public.gr_add_labour(j, 'Fitting', 500);
  -- 2,500 on the job; 300 paid
  p1 := public.gr_pay_job(j, 300);

  -- ---- discount
  perform public.gr_set_discount(j, 200, 'Regular customer');
  select * into v from public.gr_job_cards where id = j;
  r := r || 'total=' || case when v.total = 2300 and v.balance = 2000 and v.parts_total = 2000 and v.labour_total = 500 then 'ok' else 'FAIL '||v.total end || ' ';
  r := r || 'who=' || case when v.discount_by = ua and v.discount_at is not null and v.discount_reason = 'Regular customer' then 'ok' else 'FAIL' end || ' ';
  perform public.gr_set_discount(j, 100, 'Agreed again');
  select * into v from public.gr_job_cards where id = j; r := r || 'replaced=' || case when v.discount = 100 and v.balance = 2100 then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_set_discount(j, 2200.01, 'All of it'); r := r || 'below_paid=FAIL '; exception when others then r := r || 'below_paid=' || case sqlerrm when 'discount_too_big' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_set_discount(j, 50, ' '); r := r || 'no_reason=FAIL '; exception when others then r := r || 'no_reason=' || case sqlerrm when 'reason_required' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_set_discount(j, -1, 'Minus one'); r := r || 'negative=FAIL '; exception when others then r := r || 'negative=' || case sqlerrm when 'bad_amount' then 'ok' else sqlerrm end || ' '; end;
  begin update public.gr_job_cards set discount = 5 where id = j; get diagnostics n = row_count; r := r || 'direct=' || case when n = 0 then 'ok' else 'FAIL' end || ' '; exception when others then r := r || 'direct=ok '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role','authenticated')::text, true);
  begin perform public.gr_set_discount(j, 50, 'Staff tries'); r := r || 'staff=FAIL '; exception when others then r := r || 'staff=' || case sqlerrm when 'not_allowed' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  begin perform public.gr_set_discount(j, 50, 'Other garage'); r := r || 'other=FAIL '; exception when others then r := r || 'other=' || case sqlerrm when 'job_not_found' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  perform public.gr_set_discount(j, 0);
  select * into v from public.gr_job_cards where id = j; r := r || 'taken_away=' || case when v.discount = 0 and v.discount_reason is null and v.total = 2500 then 'ok' else 'FAIL' end || ' ';
  -- a discount shrinks with the bill
  l1 := public.gr_add_labour(j2, 'Look for the leak', 400);
  perform public.gr_set_discount(j2, 400, 'Nothing found');
  select * into v from public.gr_job_cards where id = j2; r := r || 'whole=' || case when v.total = 0 and v.balance = 0 then 'ok' else 'FAIL' end || ' ';
  perform public.gr_reverse_labour(l1);
  select * into v from public.gr_job_cards where id = j2; r := r || 'shrinks=' || case when v.discount = 0 and v.total = 0 then 'ok' else 'FAIL' end || ' ';
  perform public.gr_set_status(j2, 'cancelled');
  select status into v.status from public.gr_job_cards where id = j2; r := r || 'cancel_job=' || case when v.status = 'cancelled' then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_set_discount(j2, 1, 'Too late'); r := r || 'closed=FAIL '; exception when others then r := r || 'closed=' || case sqlerrm when 'job_closed' then 'ok' else sqlerrm end || ' '; end;

  -- ---- payment taken back, car still here
  begin perform public.gr_reverse_payment(p1, 'x'); r := r || 'pay_reason=FAIL '; exception when others then r := r || 'pay_reason=' || case sqlerrm when 'reason_required' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role','authenticated')::text, true);
  begin perform public.gr_reverse_payment(p1, 'Staff tries'); r := r || 'pay_staff=FAIL '; exception when others then r := r || 'pay_staff=' || case sqlerrm when 'not_allowed' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  begin perform public.gr_reverse_payment(p1, 'Other garage'); r := r || 'pay_other=FAIL '; exception when others then r := r || 'pay_other=' || case sqlerrm when 'payment_not_found' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  x := public.gr_reverse_payment(p1, 'Wrong job');
  select * into v from public.gr_job_cards where id = j;
  r := r || 'back=' || case when v.paid_total = 0 and v.balance = 2500 and exists (select 1 from public.gr_job_payments where id = x and amount = -300 and reason = 'Wrong job' and created_by = ua) then 'ok' else 'FAIL' end || ' ';
  select count(*) into n from public.credit_ledger where ref_id = j; r := r || 'no_ledger=' || case when n = 0 then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_reverse_payment(p1, 'Once more'); r := r || 'twice=FAIL '; exception when others then r := r || 'twice=' || case sqlerrm when 'already_reversed' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_reverse_payment(x, 'Undo undo'); r := r || 'undo_undo=FAIL '; exception when others then r := r || 'undo_undo=' || case sqlerrm when 'bad_payment' then 'ok' else sqlerrm end || ' '; end;

  -- ---- after hand-over on credit: 2,500 - 500 off - 700 paid = 1,300 debt, 300 paid back later and that one was a mistake
  perform public.gr_set_discount(j, 500, 'Bargained');
  perform public.gr_pay_job(j, 700);
  perform public.gr_set_status(j, 'ready'); perform public.gr_set_status(j, 'delivered');
  select debt_posted into m from public.gr_job_cards where id = j; r := r || 'debt=' || case when m = 1300 then 'ok' else 'FAIL '||m end || ' ';
  p2 := public.gr_pay_job(j, 300);
  select sum(case type when 'debt' then amount else -amount end) into m from public.credit_ledger where customer_id = v.customer_id; r := r || 'owes=' || case when m = 1000 then 'ok' else 'FAIL '||m end || ' ';
  perform public.gr_reverse_payment(p2, 'Paid for another car');
  select sum(case type when 'debt' then amount else -amount end) into m from public.credit_ledger where customer_id = v.customer_id; r := r || 'owes_again=' || case when m = 1300 then 'ok' else 'FAIL '||m end || ' ';
  select * into v from public.gr_job_cards where id = j; r := r || 'job_agrees=' || case when v.balance = 1300 then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_set_discount(j, 600, 'After hand-over'); r := r || 'handed_over=FAIL '; exception when others then r := r || 'handed_over=' || case sqlerrm when 'job_closed' then 'ok' else sqlerrm end || ' '; end;

  -- ---- reports
  select * into d from public.gr_daily_report(today, today);
  r := r || 'report=' || case when d.collected = 700 and d.parts = 2000 and d.labour = 500 then 'ok' else 'FAIL '||d.collected end || ' ';
  select * into d from public.gr_daily_corrections(today, today);
  r := r || 'corrections=' || case when d.discounts = 500 and d.cancelled_count = 2 and d.cancelled = 600 then 'ok' else 'FAIL' end || ' ';
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  select count(*) into n from public.gr_daily_corrections(today, today); r := r || 'other_report=' || case when n = 0 then 'ok' else 'FAIL' end || ' ';
  reset role; set local role anon;
  begin perform public.gr_reverse_payment(p2, 'Anonymous'); r := r || 'anon=FAIL '; exception when others then r := r || 'anon=ok '; end;
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

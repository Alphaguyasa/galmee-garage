-- gr_approval_telegram test. Run AFTER core_bot_20 and the migration (or in one rolled-back block with them); it RAISES so everything rolls back.
do $t$
declare ua uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); ta uuid; tb uuid; ca uuid; cn uuid; cb uuid; va uuid; vn uuid; vb uuid;
  j uuid; jn uuid; jb uuid; a uuid; a2 uuid; a3 uuid; a4 uuid; ref uuid := gen_random_uuid(); x jsonb; r text := ''; msg text; n int; f record;
begin
  insert into auth.users(id, aud, role, email) values (ua,'authenticated','authenticated','ga-a@test.invalid'),(us,'authenticated','authenticated','ga-s@test.invalid'),(ub,'authenticated','authenticated','ga-b@test.invalid');
  insert into public.tenants(name, vertical) values ('Test <A> & Co','garage') returning id into ta;
  insert into public.tenants(name, vertical) values ('Test B','garage') returning id into tb;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (ua, ta, 'A owner','owner'), (us, ta, 'A desk','staff'), (ub, tb, 'B owner','owner');
  insert into public.customers(tenant_id, name) values (ta, 'Linked') returning id into ca;
  insert into public.customers(tenant_id, name) values (ta, 'Not linked') returning id into cn;
  insert into public.customers(tenant_id, name) values (tb, 'Other') returning id into cb;
  insert into public.gr_vehicles(tenant_id, plate, customer_id) values (ta, 'TT-1', ca) returning id into va;
  insert into public.gr_vehicles(tenant_id, plate, customer_id) values (ta, 'TT-2', cn) returning id into vn;
  insert into public.gr_vehicles(tenant_id, plate, customer_id) values (tb, 'TT-3', cb) returning id into vb;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint) values (ta, 1, va, ca, 'Noise') returning id into j;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint) values (ta, 2, vn, cn, 'Noise') returning id into jn;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint) values (tb, 1, vb, cb, 'Noise') returning id into jb;
  insert into public.bot_links(tenant_id, kind, customer_id, chat_id, lang) values (ta, 'customer', ca, '800001', 'en');
  insert into public.bot_links(tenant_id, kind, user_id, chat_id, lang) values (ta, 'owner', ua, '800002', 'am'), (ta, 'staff', us, '800003', 'om'), (tb, 'owner', ub, '800009', 'en');

  perform set_config('role','authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role','authenticated')::text, true);
  r := 'linked=' || public.gr_customer_linked(j) || '/' || public.gr_customer_linked(jn) || '/' || public.gr_customer_linked(jb);
  a := public.gr_request_approval(j, ' Front brake <pads> ', 1800, ref);
  r := r || ' replay=' || (a = public.gr_request_approval(j, 'Front brake <pads>', 1800, ref));
  begin perform public.gr_request_approval(jn, 'Brakes', 100); msg := 'ran'; exception when others then msg := sqlerrm; end; r := r || ' unlinked=' || msg;
  begin perform public.gr_request_approval(jb, 'Brakes', 100); msg := 'ran'; exception when others then msg := sqlerrm; end; r := r || ' other_job=' || msg;
  begin perform public.gr_request_approval(j, 'x', 100); msg := 'ran'; exception when others then msg := sqlerrm; end; r := r || ' short=' || msg;
  begin perform public.gr_request_approval(j, 'Brakes', 0); msg := 'ran'; exception when others then msg := sqlerrm; end; r := r || ' free=' || msg;
  begin perform chat_id from public.gr_approvals; msg := 'ran'; exception when insufficient_privilege then msg := 'hidden'; end; r := r || ' chat=' || msg;
  select count(*) into n from (select status, expires_at from public.gr_approvals where id = a and status = 'pending' and expires_at > now() + interval '23 hours') q; r := r || ' pending=' || n;
  begin perform public.gr_decide_approval(a, '800001', true); msg := 'ran'; exception when insufficient_privilege then msg := 'denied'; end; r := r || ' staff_decides=' || msg;
  begin perform public.gr_link_approval(a, null, gen_random_uuid()); msg := 'ran'; exception when others then msg := sqlerrm; end; r := r || ' link_pending=' || msg;
  a2 := public.gr_request_approval(j, 'Wheel balance', 350.5); a3 := public.gr_request_approval(j, 'Wash', 100); a4 := public.gr_request_approval(j, 'Oil', 900);
  for n in 1..6 loop perform public.gr_request_approval(j, 'More ' || n, 10); end loop;
  begin perform public.gr_request_approval(j, 'One more', 10); msg := 'ran'; exception when others then msg := sqlerrm; end; r := r || ' eleventh=' || msg;

  perform set_config('role','postgres', true);
  select body, buttons, to_addr into f from public.notifications where buttons::text like '%' || a || '%';
  r := r || ' message=' || (f.to_addr = '800001' and f.body = E'<b>Test &lt;A&gt; &amp; Co</b> · TT-1\nFront brake &lt;pads&gt;: 1,800 ETB\nShall we add it?' and f.buttons #>> '{0,0,data}' = 'apv:' || a || ':y' and f.buttons #>> '{0,1,data}' = 'apv:' || a || ':n');
  select count(*) into n from public.notifications where tenant_id = ta and buttons is not null; r := r || ' queued=' || n;

  perform set_config('role','service_role', true); perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  r := r || ' forwarded=' || (public.gr_decide_approval(a, '800777', true) ->> 'result') || ' unknown=' || (public.gr_decide_approval(gen_random_uuid(), '800001', true) ->> 'result') || ' nothing=' || (public.gr_decide_approval(null, '800001', true) ->> 'result');
  r := r || ' yes=' || (public.gr_decide_approval(a, '800001', true) ->> 'result');
  x := public.gr_decide_approval(a, '800001', false); r := r || ' again=' || (x ->> 'result') || '/' || (x ->> 'status');
  r := r || ' no=' || (public.gr_decide_approval(a2, '800001', false) ->> 'result');
  perform set_config('role','postgres', true);
  select string_agg(to_addr || ' ' || body, ' | ' order by to_addr) into msg from public.notifications where tenant_id = ta and body like '%Wheel%' and buttons is null; r := r || ' told=[' || msg || ']';
  select count(*) into n from public.notifications where tenant_id = tb; r := r || ' other_told=' || n;
  update public.gr_approvals set expires_at = now() - interval '1 minute' where id = a3;
  perform set_config('role','service_role', true);
  r := r || ' late=' || (public.gr_decide_approval(a3, '800001', true) ->> 'result');
  r := r || '/' || (select status from public.gr_approvals where id = a3);
  perform set_config('role','postgres', true);
  update public.bot_links set active = false, revoked_at = now() where chat_id = '800001';
  perform set_config('role','service_role', true); r := r || ' unlinked_since=' || (public.gr_decide_approval(a4, '800001', true) ->> 'result');
  perform set_config('role','postgres', true); update public.bot_links set active = true, revoked_at = null where chat_id = '800001';
  update public.gr_job_cards set status = 'delivered' where id = j;
  perform set_config('role','service_role', true); r := r || ' handed_over=' || (public.gr_decide_approval(a4, '800001', true) ->> 'result');

  perform set_config('role','authenticated', true); perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  select count(id) into n from public.gr_approvals; r := r || ' b_sees=' || n;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  begin update public.gr_approvals set status = 'approved' where id = a3; msg := 'ran'; exception when insufficient_privilege then msg := 'denied'; end; r := r || ' owner_writes=' || msg;
  perform set_config('role','anon', true); perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin perform public.gr_request_approval(j, 'Brakes', 10); msg := 'ran'; exception when insufficient_privilege then msg := 'denied'; end; r := r || ' anon=' || msg;
  perform set_config('role','postgres', true);
  begin insert into public.gr_approvals(tenant_id, job_id, body, amount, mode, status, note) values (tb, jb, 'Brakes', 5, 'manual', 'pending', 'who'); msg := 'ran'; exception when check_violation then msg := 'check'; end; r := r || ' manual_pending=' || msg;
  raise exception 'RESULTS: %', r;
end $t$;

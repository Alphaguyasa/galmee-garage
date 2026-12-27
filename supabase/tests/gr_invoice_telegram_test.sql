-- gr_invoice_telegram test. It RAISES so everything rolls back.
do $$
declare r text := ''; t uuid; t2 uuid; own uuid := gen_random_uuid(); sta uuid := gen_random_uuid(); oth uuid := gen_random_uuid(); c uuid; c2 uuid; v uuid; j uuid; j2 uuid; m text; n int; x text;
begin
  insert into auth.users(id, aud, role, email) values (own,'authenticated','authenticated','gi-o@test.invalid'),(sta,'authenticated','authenticated','gi-s@test.invalid'),(oth,'authenticated','authenticated','gi-x@test.invalid');
  insert into public.tenants(name, vertical) values ('GI one','garage') returning id into t; insert into public.tenants(name, vertical) values ('GI two','garage') returning id into t2;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (own,t,'o','owner'),(sta,t,'s','staff'),(oth,t2,'x','owner');
  insert into public.customers(tenant_id, name) values (t,'Almaz') returning id into c; insert into public.customers(tenant_id, name) values (t,'Bekele') returning id into c2;
  insert into public.gr_vehicles(tenant_id, plate, customer_id) values (t,'A1',c) returning id into v;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint, status) values (t,12,v,c,'brakes','ready') returning id into j;
  insert into public.gr_vehicles(tenant_id, plate, customer_id) values (t,'A2',c2) returning id into v;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint, status) values (t,13,v,c2,'oil','ready') returning id into j2;
  insert into public.bot_links(tenant_id, kind, customer_id, chat_id, lang) values (t,'customer',c,'810001','om');
  perform set_config('request.jwt.claims', json_build_object('sub', sta, 'role','authenticated')::text, true); set local role authenticated;
  r := r || 'chat=' || public.gr_invoice_chat(j)::text || ' (expect {"lang": "om", "sends": 0}); ';
  r := r || 'not connected=' || coalesce(public.gr_invoice_chat(j2)::text, 'null') || ' (expect null); ';
  r := r || 'by itself=' || public.gr_queue_invoice(j, 'Invoice No. 12: <pads> & oil', true) || '/' || public.gr_queue_invoice(j, 'Invoice No. 12', true) || ' (expect true/false); ';
  r := r || 'by itself, not connected=' || public.gr_queue_invoice(j2, 'Invoice No. 13', true) || ' (expect false); ';
  begin perform public.gr_queue_invoice(j2, 'Invoice No. 13'); m := 'sent'; exception when others then m := sqlerrm; end; r := r || 'by hand, not connected=' || m || ' (expect customer_not_linked); ';
  foreach x in array array['Buy cheap tyres', 'Invoice No. 112', repeat('12 ', 1200)] loop
    begin perform public.gr_queue_invoice(j, x); m := 'sent'; exception when others then m := sqlerrm; end; r := r || 'other text=' || m || ' (expect bad_body); ';
  end loop;
  r := r || 'by hand=' || public.gr_queue_invoice(j, 'Invoice No. 12') || '/' || public.gr_queue_invoice(j, 'Invoice No. 12') || ' (expect true/true); ';
  begin perform public.gr_queue_invoice(j, 'Invoice No. 12'); m := 'sent'; exception when others then m := sqlerrm; end; r := r || 'a fourth=' || m || ' (expect send_limit); ';
  r := r || 'counted=' || (public.gr_invoice_chat(j)->>'sends') || ' (expect 3); ';
  begin insert into public.gr_invoice_sends(job_id) values (j); m := 'yes'; exception when insufficient_privilege then m := 'denied'; end; r := r || 'client writes=' || m || ' (expect denied); ';
  reset role;
  select count(*) || '/' || max(to_addr) || '/' || bool_or(body = 'Invoice No. 12: &lt;pads&gt; &amp; oil') || '/' || bool_and(channel = 'telegram') into m from public.notifications where tenant_id = t; r := r || 'queued=' || m || ' (expect 3/810001/true/true); ';
  perform set_config('request.jwt.claims', json_build_object('sub', oth, 'role','authenticated')::text, true); set local role authenticated;
  r := r || 'another garage sees=' || coalesce(public.gr_invoice_chat(j)::text, 'null') || '/' || (select count(*) from public.gr_invoice_sends) || ' (expect null/0); ';
  begin perform public.gr_queue_invoice(j, 'Invoice No. 12'); m := 'sent'; exception when others then m := sqlerrm; end; r := r || 'another garage sends=' || m || ' (expect job_not_found); ';
  reset role;
  update public.gr_job_cards set status = 'cancelled' where id = j2; insert into public.bot_links(tenant_id, kind, customer_id, chat_id, lang) values (t,'customer',c2,'810002','en');
  perform set_config('request.jwt.claims', json_build_object('sub', own, 'role','authenticated')::text, true); set local role authenticated;
  begin perform public.gr_queue_invoice(j2, 'Invoice No. 13'); m := 'sent'; exception when others then m := sqlerrm; end; reset role; r := r || 'cancelled job=' || m || ' (expect job_closed); ';
  r := r || 'anon may=' || has_function_privilege('anon','public.gr_queue_invoice(uuid,text,boolean)','execute') || '/' || has_function_privilege('anon','public.gr_invoice_chat(uuid)','execute') || ' (expect false/false); ';
  raise exception 'RESULTS: %', r;
end $$;

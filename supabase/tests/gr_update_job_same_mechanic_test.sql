-- Run after ../20261228060000_gr_update_job_same_mechanic.sql in the same rolled-back block.
do $t$
declare ta uuid; tb uuid; ua uuid := gen_random_uuid(); ub uuid := gen_random_uuid(); m1 uuid; m2 uuid; m3 uuid; mb uuid; j uuid; j2 uuid; r text := '';
begin
  insert into auth.users(id, aud, role, email) values (ua,'authenticated','authenticated',ua||'@example.invalid'),(ub,'authenticated','authenticated',ub||'@example.invalid');
  insert into public.tenants(name, vertical) values ('Test garage A','garage') returning id into ta;
  insert into public.tenants(name, vertical) values ('Test garage B','garage') returning id into tb;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (ua, ta, 'Test Owner','owner'),(ub, tb, 'Other Owner','owner');
  insert into public.gr_mechanics(tenant_id, name) values (ta,'Left') returning id into m1;
  insert into public.gr_mechanics(tenant_id, name) values (ta,'Here') returning id into m2;
  insert into public.gr_mechanics(tenant_id, name) values (ta,'Left too') returning id into m3;
  insert into public.gr_mechanics(tenant_id, name) values (tb,'Of another') returning id into mb;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  j := public.gr_open_job('TEST 1', 'Brake noise', p_customer_name => 'Test Customer', p_mechanic => m1);
  j2 := public.gr_open_job('TEST 2', 'Oil leak', p_customer_name => 'Test Customer 2');
  reset role; update public.gr_mechanics set active = false where id in (m1, m3); set local role authenticated;
  begin perform public.gr_update_job(j, m1, 'Pads', 1000);
    r := r || 'left_keeps_job=' || (select (mechanic_id = m1)::text || '/' || work_done || '/' || odometer_km from public.gr_job_cards where id = j) || ' (expect true/Pads/1000); ';
  exception when others then r := r || 'left_keeps_job=' || sqlerrm || ' (expect true/Pads/1000); '; end;
  begin perform public.gr_update_job(j, m3, 'Pads', 1000); r := r || 'other_who_left=taken (expect mechanic_not_found); '; exception when others then r := r || 'other_who_left=' || sqlerrm || ' (expect mechanic_not_found); '; end;
  begin perform public.gr_update_job(j2, m1, null, null); r := r || 'left_on_new_job=taken (expect mechanic_not_found); '; exception when others then r := r || 'left_on_new_job=' || sqlerrm || ' (expect mechanic_not_found); '; end;
  begin perform public.gr_update_job(j2, mb, null, null); r := r || 'of_another_garage=taken (expect mechanic_not_found); '; exception when others then r := r || 'of_another_garage=' || sqlerrm || ' (expect mechanic_not_found); '; end;
  perform public.gr_update_job(j, m2, 'Pads', 1000); r := r || 'handed_on=' || (select (mechanic_id = m2)::text from public.gr_job_cards where id = j) || ' (expect true); ';
  begin perform public.gr_update_job(j, m1, 'Pads', 1000); r := r || 'back_to_left=taken (expect mechanic_not_found); '; exception when others then r := r || 'back_to_left=' || sqlerrm || ' (expect mechanic_not_found); '; end;
  perform public.gr_update_job(j, null, null, null); r := r || 'none=' || (select (mechanic_id is null and work_done is null)::text from public.gr_job_cards where id = j) || ' (expect true); ';
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  begin perform public.gr_update_job(j, null, 'x', 1); r := r || 'other_business=taken (expect job_not_found); '; exception when others then r := r || 'other_business=' || sqlerrm || ' (expect job_not_found); '; end;
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

-- Run after ../20261222192000_gr_job_photos.sql in the same rolled-back block. Every check must say ok (18 checks).
-- On the live project Supabase may forbid deleting storage rows by SQL; file_delete then says "ok" only through the policy text, so read that line by eye.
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
  p := ta || '/' || j || '/' || gen_random_uuid() || '.jpg';
  insert into storage.objects(bucket_id, name) values ('gr-job-photos', p); r := r || 'upload=ok ';
  begin insert into storage.objects(bucket_id, name) values ('gr-job-photos', tb || '/' || jb || '/' || gen_random_uuid() || '.jpg'); r := r || 'upload_other=FAIL '; exception when others then r := r || 'upload_other=ok '; end;
  begin insert into storage.objects(bucket_id, name) values ('gr-job-photos', ta || '/' || jb || '/' || gen_random_uuid() || '.jpg'); r := r || 'upload_wrong_job=FAIL '; exception when others then r := r || 'upload_wrong_job=ok '; end;
  begin insert into storage.objects(bucket_id, name) values ('gr-job-photos', ta || '/' || j || '/x.svg'); r := r || 'upload_name=FAIL '; exception when others then r := r || 'upload_name=ok '; end;
  x := public.gr_add_job_photo(j, 'before', p, ' Scratch on the door ');
  r := r || 'add=' || case when exists (select 1 from public.gr_job_photos where id = x and note = 'Scratch on the door' and created_by = us) then 'ok' else 'FAIL' end || ' ';
  r := r || 'retry=' || case when public.gr_add_job_photo(j, 'before', p) = x then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_add_job_photo(j, 'later', p); r := r || 'stage=FAIL '; exception when others then r := r || 'stage=' || case sqlerrm when 'bad_stage' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_add_job_photo(j2, 'before', p); r := r || 'other_path=FAIL '; exception when others then r := r || 'other_path=' || case sqlerrm when 'bad_file' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_add_job_photo(j, 'before', ta || '/' || j || '/' || gen_random_uuid() || '.jpg'); r := r || 'missing=FAIL '; exception when others then r := r || 'missing=' || case sqlerrm when 'file_missing' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_delete_job_photo(x); r := r || 'staff_delete=FAIL '; exception when others then r := r || 'staff_delete=' || case sqlerrm when 'not_allowed' then 'ok' else sqlerrm end || ' '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role','authenticated')::text, true);
  select (select count(*) from public.gr_job_photos) + (select count(*) from storage.objects where bucket_id = 'gr-job-photos') into n; r := r || 'other_sees=' || case when n = 0 then 'ok' else 'FAIL' end || ' ';
  perform set_config('request.jwt.claims', json_build_object('sub', ua, 'role','authenticated')::text, true);
  begin delete from storage.objects where name = p; get diagnostics n = row_count; r := r || 'file_kept=' || case when n = 0 then 'ok' else 'FAIL' end || ' '; exception when others then r := r || 'file_kept=ok '; end;
  r := r || 'delete=' || case when public.gr_delete_job_photo(x) = p then 'ok' else 'FAIL' end || ' ';
  begin delete from storage.objects where name = p; get diagnostics n = row_count; r := r || 'file_delete=' || case when n = 1 then 'ok' else 'FAIL' end || ' '; exception when others then r := r || 'file_delete=' || replace(sqlerrm, ' ', '_') || ' '; end;
  for i in 1..12 loop
    p := ta || '/' || j || '/' || gen_random_uuid() || '.jpg';
    insert into storage.objects(bucket_id, name) values ('gr-job-photos', p); y := public.gr_add_job_photo(j, 'after', p);
  end loop;
  p := ta || '/' || j || '/' || gen_random_uuid() || '.jpg'; insert into storage.objects(bucket_id, name) values ('gr-job-photos', p);
  begin perform public.gr_add_job_photo(j, 'after', p); r := r || 'thirteenth=FAIL '; exception when others then r := r || 'thirteenth=' || case sqlerrm when 'too_many_photos' then 'ok' else sqlerrm end || ' '; end;
  perform public.gr_add_labour(j, 'Work', 500); perform public.gr_pay_job(j, 500);
  begin perform public.gr_delete_job_photo(y); r := r || 'paid_locked=FAIL '; exception when others then r := r || 'paid_locked=' || case sqlerrm when 'photo_locked' then 'ok' else sqlerrm end || ' '; end;
  perform public.gr_set_status(j, 'ready'); perform public.gr_set_status(j, 'delivered');
  begin insert into storage.objects(bucket_id, name) values ('gr-job-photos', ta || '/' || j || '/' || gen_random_uuid() || '.jpg'); r := r || 'upload_closed=FAIL '; exception when others then r := r || 'upload_closed=ok '; end;
  reset role; set local role anon;
  select count(*) into n from storage.objects where bucket_id = 'gr-job-photos'; r := r || 'anon=' || case when n = 0 then 'ok' else 'FAIL' end || ' ';
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

-- Test for 20261224231000_gr_promises.sql (run after it). Always rolls back; prints RESULTS: ...
do $t$
declare ta uuid := gen_random_uuid(); tb uuid := gen_random_uuid(); uo uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ub uuid := gen_random_uuid();
  d date := (now() at time zone 'Africa/Addis_Ababa')::date; ja uuid; jb uuid; tok text; v text; n int; r text := '';
begin
  insert into auth.users(id, aud, role, email) select u, 'authenticated', 'authenticated', u || '@test.invalid' from unnest(array[uo, us, ub]) u;
  insert into public.tenants(id, name, vertical) values (ta, 'Garage A', 'garage'), (tb, 'Garage B', 'garage');
  insert into public.profiles(user_id, tenant_id, full_name, role) values (uo, ta, 'Owner', 'owner'), (us, ta, 'Clerk', 'staff'), (ub, tb, 'B owner', 'owner');
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  jb := public.gr_open_job('AA 3 99999', 'Other garage', null, 'B customer', '0911000009');
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  ja := public.gr_open_job('AA 3 11111', 'Brakes', null, 'Hana', '0911000001');
  perform public.gr_promise(ja, d + 1, '16:00');
  perform public.gr_promise(ja, d + 1, '16:00');
  perform public.gr_promise(ja, d + 3, null);
  select format('%s/%s/%s/%s', ready_on - d, ready_time is null, jsonb_array_length(earlier), earlier->0->>'by') into v from public.gr_job_promises where job_id = ja;
  r := r || format('promised again=%s (expect 3/t/1/Clerk); ', v);
  begin perform public.gr_promise(ja, d - 1, null); v := 'ok'; exception when others then v := sqlerrm; end; r := r || format('yesterday=%s (expect bad_date); ', v);
  begin perform public.gr_promise(jb, d, null); v := 'ok'; exception when others then v := sqlerrm; end; r := r || format('job of another garage=%s (expect job_not_found); ', v);
  begin insert into public.gr_job_promises(job_id, ready_on) values (ja, d); v := 'ok'; exception when insufficient_privilege then v := 'denied'; end; r := r || format('past the function=%s (expect denied); ', v);
  insert into public.gr_status_links(job_id) values (ja) returning token into tok;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  perform public.gr_promise(jb, d + 5, null);
  select count(*) into n from public.gr_job_promises; r := r || format('another garage sees=%s (expect 1, its own); ', n);

  perform set_config('role', 'anon', true); perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  perform set_config('request.headers', '{}', true);
  select count(*) into n from public.gr_job_promises; r := r || format('public without a link=%s (expect 0); ', n);
  perform set_config('request.headers', json_build_object('x-status-token', tok)::text, true);
  select string_agg((ready_on - d)::text, ',') into v from public.gr_job_promises; r := r || format('public with the link=%s (expect 3); ', v);
  begin select set_by_name into v from public.gr_job_promises; v := 'seen'; exception when insufficient_privilege then v := 'denied'; end; r := r || format('who said it=%s (expect denied); ', v);
  begin perform public.gr_promise(ja, d, null); v := 'ok'; exception when insufficient_privilege then v := 'denied'; end; r := r || format('public promises=%s (expect denied); ', v);

  perform set_config('role', 'authenticated', true); perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  perform public.gr_promise(ja, null, null);
  select count(*) into n from public.gr_job_promises; r := r || format('taken off=%s (expect 0); ', n);
  perform public.gr_set_status(ja, 'cancelled');
  begin perform public.gr_promise(ja, d, null); v := 'ok'; exception when others then v := sqlerrm; end; r := r || format('closed job=%s (expect job_closed)', v);
  perform set_config('role', 'postgres', true);
  raise exception 'RESULTS: %', r;
end $t$;

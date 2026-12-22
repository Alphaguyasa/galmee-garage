-- Run after pending/20261213220000_gr_status_link_hide_cancelled.sql (same rolled-back block).
-- Uses the garage demo tenant with its own test car and three jobs, each with a link.
-- Expected: RESULTS: open=1 cancelled=0 delivered_3d=1 delivered_20d=0 foreign_token=0 no_token=0
do $t$
declare ta uuid; cu uuid; v uuid; j1 uuid; j2 uuid; j3 uuid; j4 uuid; t1 text; t2 text; t3 text; t4 text; tf text := encode(extensions.gen_random_bytes(24), 'hex'); n int; r text := '';
begin
  select id into ta from public.tenants where name = 'Galmee Garage Demo';
  insert into public.customers(tenant_id, name) values (ta, 'Link Tester') returning id into cu;
  insert into public.gr_vehicles(tenant_id, plate, customer_id) values (ta, 'TEST-77777', cu) returning id into v;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint, status) values (ta, 900101, v, cu, 'Open job', 'in_progress') returning id into j1;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint, status) values (ta, 900102, v, cu, 'Cancelled job', 'cancelled') returning id into j2;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint, status, delivered_at) values (ta, 900103, v, cu, 'Recent', 'delivered', now() - interval '3 days') returning id into j3;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, complaint, status, delivered_at) values (ta, 900104, v, cu, 'Old', 'delivered', now() - interval '20 days') returning id into j4;
  insert into public.gr_status_links(tenant_id, job_id) values (ta, j1) returning token into t1;
  insert into public.gr_status_links(tenant_id, job_id) values (ta, j2) returning token into t2;
  insert into public.gr_status_links(tenant_id, job_id) values (ta, j3) returning token into t3;
  insert into public.gr_status_links(tenant_id, job_id) values (ta, j4) returning token into t4;

  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;
  perform set_config('request.headers', json_build_object('x-status-token', t1)::text, true);
  select count(*) into n from public.gr_job_cards; r := r || 'open=' || n || ' ';
  perform set_config('request.headers', json_build_object('x-status-token', t2)::text, true);
  select count(*) into n from public.gr_job_cards; r := r || 'cancelled=' || n || ' ';
  perform set_config('request.headers', json_build_object('x-status-token', t3)::text, true);
  select count(*) into n from public.gr_job_cards; r := r || 'delivered_3d=' || n || ' ';
  perform set_config('request.headers', json_build_object('x-status-token', t4)::text, true);
  select count(*) into n from public.gr_job_cards; r := r || 'delivered_20d=' || n || ' ';
  perform set_config('request.headers', json_build_object('x-status-token', tf)::text, true);
  select count(*) into n from public.gr_job_cards; r := r || 'foreign_token=' || n || ' ';
  perform set_config('request.headers', '{}', true);
  select count(*) into n from public.gr_job_cards; r := r || 'no_token=' || n;
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

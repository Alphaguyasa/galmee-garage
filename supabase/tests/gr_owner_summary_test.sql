-- gr_owner_summary test. Run with Supabase `execute_sql` after the migration (or wrapped with it in one block);
-- it RAISES so everything rolls back. Uses the existing demo owners (no auth.users writes) and compares
-- before/after, so the garage demo data is fine.
do $$
declare
  us uuid := '048556da-2a32-4666-bb18-7955456a2734';  -- Galmee Garage Demo owner
  up uuid := 'b2a3e6ed-0def-44d1-89da-37d08f451de2';  -- Galmee Pharmacy Demo owner
  j1 uuid; j2 uuid; b record; x record; r text := '';
  today date := (now() at time zone 'Africa/Addis_Ababa')::date;
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  select * into b from public.gr_owner_summary;
  r := r || 'rows=' || (select count(*) from public.gr_owner_summary) || ' (expect 1); ';
  r := r || 'day=' || (b.day = today) || ' (expect true); ';

  j1 := public.gr_open_job('TT-90001', 'Brake noise (test)', null, 'Summary Test One', '0911000901');
  perform public.gr_add_labour(j1, 'Brake pads (test)', 1000);
  perform public.gr_pay_job(j1, 600, 'cash');
  perform public.gr_set_status(j1, 'ready');
  perform public.gr_set_status(j1, 'delivered', today + 30);
  j2 := public.gr_open_job('TT-90002', 'Oil change (test)', null, 'Summary Test Two', '0911000902');
  perform public.gr_add_labour(j2, 'Oil (test)', 300);
  perform public.gr_pay_job(j2, 300, 'telebirr');
  perform public.gr_set_status(j2, 'ready');

  select * into x from public.gr_owner_summary;
  r := r || 'tx+' || (x.tx_count - b.tx_count) || ' sales+' || (x.sales_total - b.sales_total) || ' cash+' || (x.cash_total - b.cash_total)
       || ' credit+' || (x.credit_total - b.credit_total) || ' (expect tx+1 sales+1000.00 cash+600.00 credit+400.00); ';
  r := r || 'owed+' || (x.owed_total - b.owed_total) || ' attention+' || (x.attention_count - b.attention_count)
       || ' (expect owed+400.00 attention+1); ';
  r := r || 'telebirr+' || ((x.extra->>'telebirr_total')::numeric - (b.extra->>'telebirr_total')::numeric)
       || ' collected+' || ((x.extra->>'collected_total')::numeric - (b.extra->>'collected_total')::numeric)
       || ' open+' || ((x.extra->>'open_jobs')::int - (b.extra->>'open_jobs')::int)
       || ' ready+' || ((x.extra->>'ready_jobs')::int - (b.extra->>'ready_jobs')::int)
       || ' (expect telebirr+300.00 collected+900.00 open+1 ready+1); ';
  r := r || 'no names=' || (x.extra::text not like '%Summary Test%' and x.extra::text not like '%TT-9000%') || ' (expect true); ';

  perform set_config('request.jwt.claims', json_build_object('sub', up, 'role', 'authenticated')::text, true);
  r := r || 'pharmacy owner sees garage=' || (select count(*) from public.gr_owner_summary) || ' (expect 0); ';

  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform 1 from public.gr_owner_summary;
    r := r || 'anon=allowed (expect permission denied); ';
  exception when insufficient_privilege then r := r || 'anon=permission denied (expect permission denied); ';
  end;
  perform set_config('role', 'postgres', true);
  r := r || 'authenticated may write=' || (has_table_privilege('authenticated', 'public.gr_owner_summary', 'UPDATE')
       or has_table_privilege('authenticated', 'public.gr_owner_summary', 'INSERT')) || ' (expect false); ';
  raise exception 'GR_SUMMARY_TEST_RESULTS: %', r;
end $$;

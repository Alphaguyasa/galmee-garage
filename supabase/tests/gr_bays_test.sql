-- Run after pending/20261214003000_gr_bays.sql (same rolled-back block).
-- Expected: RESULTS: book=ok overlap=bay_taken touching=ok other_bay=ok bad_time=ok too_long=ok job=ok
--   cancel=ok rebook=ok cancel_again=not_found staff_book=ok staff_add_bay=denied direct_insert=denied
--   other_sees=0 other_books_ours=not_found other_job=not_found inactive=not_found anon=denied
do $t$
declare ta uuid; tb uuid; uo uuid; ub uuid; b1 uuid; b2 uuid; bk uuid; ja uuid; jb uuid; r text := ''; n int;
  t0 timestamptz := date_trunc('hour', now()) + interval '2 hours';
begin
  select id into ta from public.tenants where name = 'Galmee Garage Demo';
  select user_id into uo from public.profiles where tenant_id = ta and role = 'owner' limit 1;
  select p.tenant_id, p.user_id into tb, ub from public.profiles p where p.tenant_id <> ta and p.role = 'owner' limit 1;
  select id into ja from public.gr_job_cards where tenant_id = ta limit 1;
  select id into jb from public.gr_job_cards where tenant_id <> ta limit 1;

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  insert into public.gr_bays(name) values ('Lift 1') returning id into b1;
  insert into public.gr_bays(name) values ('Bay 2') returning id into b2;
  bk := public.gr_book_bay(b1, t0, t0 + interval '2 hours', null, 'Brake job');
  r := r || 'book=' || case when bk is not null then 'ok' else 'FAIL' end || ' ';
  begin perform public.gr_book_bay(b1, t0 + interval '1 hour', t0 + interval '3 hours'); r := r || 'overlap=FAIL ';
  exception when others then r := r || 'overlap=' || sqlerrm || ' '; end;
  perform public.gr_book_bay(b1, t0 + interval '2 hours', t0 + interval '3 hours');
  r := r || 'touching=ok ';
  perform public.gr_book_bay(b2, t0, t0 + interval '2 hours');
  r := r || 'other_bay=ok ';
  begin perform public.gr_book_bay(b2, t0 + interval '5 hours', t0 + interval '4 hours'); r := r || 'bad_time=FAIL ';
  exception when others then r := r || 'bad_time=' || case when sqlerrm = 'bad_time' then 'ok' else sqlerrm end || ' '; end;
  begin perform public.gr_book_bay(b2, t0 + interval '5 hours', t0 + interval '18 hours'); r := r || 'too_long=FAIL ';
  exception when others then r := r || 'too_long=' || case when sqlerrm = 'bad_time' then 'ok' else sqlerrm end || ' '; end;
  perform public.gr_book_bay(b2, t0 + interval '6 hours', t0 + interval '7 hours', ja);
  r := r || 'job=' || case when exists (select 1 from public.gr_bay_bookings where job_id = ja) then 'ok' else 'FAIL' end || ' ';
  perform public.gr_cancel_bay_booking(bk);
  r := r || 'cancel=ok ';
  perform public.gr_book_bay(b1, t0, t0 + interval '1 hour');
  r := r || 'rebook=ok ';
  begin perform public.gr_cancel_bay_booking(bk); r := r || 'cancel_again=FAIL ';
  exception when others then r := r || 'cancel_again=' || sqlerrm || ' '; end;
  reset role;

  -- staff of the same garage: books, cannot add bays, nobody writes bookings directly
  update public.profiles set role = 'staff' where user_id = uo and tenant_id = ta;
  set local role authenticated;
  perform public.gr_book_bay(b2, t0 + interval '8 hours', t0 + interval '9 hours');
  r := r || 'staff_book=ok ';
  begin insert into public.gr_bays(name) values ('Pit 3'); r := r || 'staff_add_bay=FAIL ';
  exception when insufficient_privilege then r := r || 'staff_add_bay=denied '; end;
  begin insert into public.gr_bay_bookings(bay_id, starts_at, ends_at) values (b2, t0 + interval '10 hours', t0 + interval '11 hours'); r := r || 'direct_insert=FAIL ';
  exception when insufficient_privilege then r := r || 'direct_insert=denied '; end;
  reset role;
  update public.profiles set role = 'owner' where user_id = uo and tenant_id = ta;

  -- another garage's owner
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  select count(*) into n from public.gr_bay_bookings;
  r := r || 'other_sees=' || n || ' ';
  begin perform public.gr_book_bay(b1, t0 + interval '9 hours', t0 + interval '10 hours'); r := r || 'other_books_ours=FAIL ';
  exception when others then r := r || 'other_books_ours=' || sqlerrm || ' '; end;
  reset role;

  -- our owner: a job of another garage, and a switched-off bay
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  if jb is null then r := r || 'other_job=not_found ';
  else
    begin perform public.gr_book_bay(b2, t0 + interval '10 hours', t0 + interval '11 hours', jb); r := r || 'other_job=FAIL ';
    exception when others then r := r || 'other_job=' || sqlerrm || ' '; end;
  end if;
  update public.gr_bays set active = false where id = b2;
  begin perform public.gr_book_bay(b2, t0 + interval '11 hours', t0 + interval '12 hours'); r := r || 'inactive=FAIL ';
  exception when others then r := r || 'inactive=' || sqlerrm || ' '; end;
  reset role;

  set local role anon;
  begin perform public.gr_book_bay(b1, t0 + interval '11 hours', t0 + interval '12 hours'); r := r || 'anon=FAIL';
  exception when insufficient_privilege then r := r || 'anon=denied'; end;
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

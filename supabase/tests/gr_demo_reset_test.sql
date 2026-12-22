-- Run after pending/20261213223000_gr_demo_reset.sql (rolled back at the end).
-- Uses the "Galmee Garage Demo" business and its owner (both exist live), and any other business's owner.
-- A result passes when it equals, or starts with, its "(expect ...)" text.
do $t$
declare ta uuid; tb uuid; uo uuid; ub uuid; r text := ''; n int; n2 int; s text; other_before int; other_after int;
begin
  select id into ta from public.tenants where name = 'Galmee Garage Demo';
  select user_id into uo from public.profiles where tenant_id = ta and role = 'owner' limit 1;
  select p.tenant_id, p.user_id into tb, ub from public.profiles p where p.tenant_id <> ta and p.role = 'owner' limit 1;
  select count(*) into other_before from public.customers where tenant_id <> ta;

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  n := public.gr_demo_reset();
  r := r || 'jobs=' || n || ' (expect 35); ';
  select sum(balance) into n from public.gr_job_cards where balance > 0 and status <> 'cancelled';
  r := r || 'unpaid board=' || n || ' (expect 34500); ';
  select string_agg(status || ':' || c, ',' order by status) into s
    from (select status, count(*) c from public.gr_job_cards where status not in ('delivered', 'cancelled') group by status) x;
  r := r || 'yard=' || s || ' (expect in_progress:2,open:1,ready:1,waiting_parts:2); ';
  select count(*) into n from public.gr_job_cards where status not in ('delivered', 'cancelled') and opened_at < now() - interval '7 days';
  r := r || 'stale in yard=' || n || ' (expect 1); ';
  select count(*) into n from public.gr_job_cards j join public.gr_vehicles v on v.id = j.vehicle_id where v.plate = '3-AA 24680';
  r := r || 'demo plate visits=' || n || ' (expect 3); ';
  select coalesce(sum(amount), 0) into n from public.credit_ledger where type = 'debt';
  r := r || 'credit ledger debt=' || n || ' (expect 24500); ';
  select count(*) into n from public.gr_job_cards where status = 'delivered' and balance = 0;
  r := r || 'paid history=' || n || ' (expect 26); ';
  select count(*) into n from public.gr_vehicles; select count(*) into n2 from public.items;
  r := r || 'cars/parts=' || n || '/' || n2 || ' (expect 14/16); ';
  select sum(qty) into n from public.stock_batches;
  r := r || 'stock left=' || n || ' (expect 446); ';

  -- an app write, then reset again: same numbers
  insert into public.gr_mechanics(name) values ('Extra Mechanic');
  n := public.gr_demo_reset();
  select sum(balance) into n from public.gr_job_cards where balance > 0 and status <> 'cancelled';
  select count(*) into n2 from public.gr_mechanics;
  r := r || 'second reset board/mechanics=' || n || '/' || n2 || ' (expect 34500/4); ';
  reset role;

  -- staff of the demo business
  update public.profiles set role = 'staff' where user_id = uo and tenant_id = ta;
  set local role authenticated;
  begin perform public.gr_demo_reset(); r := r || 'staff=allowed (expect owner_only); ';
  exception when others then r := r || 'staff=' || sqlerrm || ' (expect owner_only); '; end;
  reset role;
  update public.profiles set role = 'owner' where user_id = uo and tenant_id = ta;

  -- another business's owner
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', ub, 'role', 'authenticated')::text, true);
  begin perform public.gr_demo_reset(); r := r || 'other business=allowed (expect not_demo_tenant); ';
  exception when others then r := r || 'other business=' || sqlerrm || ' (expect not_demo_tenant); '; end;
  reset role;
  select count(*) into other_after from public.customers where tenant_id <> ta;
  r := r || 'other customers untouched=' || (other_before = other_after) || ' (expect true); ';

  set local role anon;
  begin perform public.gr_demo_reset(); r := r || 'anon=allowed (expect denied); ';
  exception when insufficient_privilege then r := r || 'anon=denied (expect denied); '; end;
  reset role;
  raise exception 'RESULTS: %', r;
end $t$;

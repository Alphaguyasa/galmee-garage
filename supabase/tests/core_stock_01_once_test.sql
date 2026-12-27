-- core_stock_01 test. Run after core_stock_01; it RAISES so everything rolls back.
do $$
declare uo uuid := gen_random_uuid(); us uuid := gen_random_uuid(); ux uuid := gen_random_uuid(); ta uuid; tb uuid; ia uuid; i2 uuid; ib uuid; r text := ''; msg text;
  r1 uuid := gen_random_uuid(); r2 uuid := gen_random_uuid(); r3 uuid := gen_random_uuid(); b1 uuid; b2 uuid; n int; k numeric; k2 numeric; x record;
begin
  insert into auth.users(id, aud, role, email) select u, 'authenticated', 'authenticated', u || '@example.invalid' from unnest(array[uo, us, ux]) u;
  insert into public.tenants(name, vertical) values ('Once test A', 'wholesale') returning id into ta;
  insert into public.tenants(name, vertical) values ('Once test B', 'garage') returning id into tb;
  insert into public.profiles(user_id, tenant_id, full_name, role) values (uo, ta, 'Owner', 'owner'), (us, ta, 'Clerk', 'staff'), (ux, tb, 'Neighbour', 'owner');
  insert into public.items(tenant_id, name_en, price, cost) values (ta, 'Pasta', 10, 8) returning id into ia;
  insert into public.items(tenant_id, name_en, price, cost) values (ta, 'Sugar', 10, 8) returning id into i2;
  insert into public.items(tenant_id, name_en, price, cost) values (tb, 'Filter', 10, 8) returning id into ib;

  perform set_config('request.jwt.claims', json_build_object('sub', us, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin perform public.receive_stock_once(ia, 5, 8, r1); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'staff receives=' || msg || ' (expect not_allowed); ';
  begin perform public.wh_stock_out_once(ia, 5, 'damaged', r1); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'staff takes out=' || msg || ' (expect not_allowed); ';

  perform set_config('request.jwt.claims', json_build_object('sub', uo, 'role', 'authenticated')::text, true);
  b1 := public.receive_stock_once(ia, 50, 8, r1, 'B-1', current_date + 90);
  b2 := public.receive_stock_once(ia, 50, 8, r1, 'B-1', current_date + 90);
  select count(*), sum(qty) into n, k from public.stock_batches where item_id = ia;
  r := r || 'sent twice=' || n || '/' || trim_scale(k) || '/' || (b1 = b2) || ' (expect 1/50/true); ';
  select * into x from public.stock_batches where id = b1;
  r := r || 'batch and expiry=' || x.batch_no || '/' || (x.expiry_date = current_date + 90) || ' (expect B-1/true); ';
  perform public.receive_stock_once(ia, 50, 8, r2);
  select count(*), sum(qty) into n, k from public.stock_batches where item_id = ia;
  r := r || 'the same goods again on purpose=' || n || '/' || trim_scale(k) || ' (expect 2/100); ';
  begin perform public.receive_stock_once(ia, 51, 8, r1); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'reference with another quantity=' || msg || ' (expect client_ref_reused); ';
  begin perform public.receive_stock_once(i2, 50, 8, r1); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'reference with another item=' || msg || ' (expect client_ref_reused); ';
  begin perform public.wh_stock_out_once(ia, 50, 'damaged', r1); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'reference of a delivery to take out=' || msg || ' (expect client_ref_reused); ';
  begin perform public.receive_stock_once(ia, 5, 8, null); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'no reference=' || msg || ' (expect ref_required); ';
  begin perform public.receive_stock_once(ia, 0, 8, gen_random_uuid()); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'nothing received=' || msg || ' (expect bad_qty); ';
  begin perform public.receive_stock_once(ib, 5, 8, gen_random_uuid()); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'item of another business=' || msg || ' (expect item_not_found); ';
  -- A refused try leaves the reference free.
  begin perform public.receive_stock_once(ia, 7, -1, r3); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'refused=' || msg || ' (expect bad_cost); ';
  perform public.receive_stock_once(ia, 7, 8, r3);
  select sum(qty) into k from public.stock_batches where item_id = ia;
  r := r || 'and goes through once corrected=' || trim_scale(k) || ' (expect 107); ';

  r3 := gen_random_uuid();
  k := public.wh_stock_out_once(ia, 60, 'damaged', r3);
  k2 := public.wh_stock_out_once(ia, 60, 'damaged', r3);
  r := r || 'taken out twice=' || trim_scale(k) || '/' || trim_scale(k2) || ' (expect 47/47); ';
  select sum(qty) into k from public.stock_batches where item_id = ia;
  r := r || 'on the shelf=' || trim_scale(k) || ' (expect 47); ';
  begin perform public.wh_stock_out_once(ia, 48, 'damaged', gen_random_uuid()); msg := 'ok'; exception when others then msg := sqlerrm; end;
  r := r || 'more than there is=' || msg || ' (expect insufficient_stock); ';
  begin select count(*) into n from private.stock_refs; msg := 'ok'; exception when insufficient_privilege then msg := 'denied'; end;
  r := r || 'reading the references=' || msg || ' (expect denied); ';

  -- The same reference in another business is another one.
  perform set_config('request.jwt.claims', json_build_object('sub', ux, 'role', 'authenticated')::text, true);
  perform public.receive_stock_once(ib, 3, 8, r1);
  reset role;
  select sum(qty) into k from public.stock_batches where item_id = ib;
  r := r || 'another business with the same reference=' || trim_scale(k) || ' (expect 3); ';
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  begin perform public.receive_stock_once(ia, 1, 1, gen_random_uuid()); msg := 'ok'; exception when insufficient_privilege then msg := 'denied'; when others then msg := sqlerrm; end;
  r := r || 'signed out=' || msg || ' (expect denied); ';
  reset role;
  raise exception 'RESULTS: %', r;
end $$;

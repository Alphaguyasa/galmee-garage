-- gr_demo_reset: puts the "Galmee Garage Demo" business back into the scripted state of the 5-minute demo
-- (W4_GROWTH build step 12, garage part; script in section 4.3). Safe to run any number of times.
--
-- The scripted state, relative to today:
--   * unpaid board total 34,500 birr: three cars already handed over on credit (12,000 + 8,500 + 4,000) and six
--     jobs still in the yard (10,000 of work not yet paid);
--   * the yard: 1 waiting, 2 in repair, 2 waiting for parts (one of them 10 days: the "more than 7 days" flag), 1 ready;
--   * demo plate 3-AA 24680 (Toyota Corolla) is in for the third time: two earlier paid visits in its history;
--   * 24 earlier jobs, paid in full, spread over the last two months (reports and mechanic labour have figures);
--   * 4 mechanics, 16 parts with stock, 14 cars and owners. All names are made up; phones use 0900 000 3xx.
-- Parts used on jobs leave stock (batch + 'out' movement), payments are core payments linked to the job, unpaid
-- balances of handed-over cars are posted to the credit ledger as the app does.
--
-- Guards: signed in, owner, business named exactly 'Galmee Garage Demo' with vertical garage; any other business
-- raises not_demo_tenant before anything is touched. Every statement is filtered on that one tenant id. If a row of
-- another product points at a demo customer, item or payment (it should not), the delete fails and the whole call
-- rolls back: nothing half-done. Staff accounts, the business, its settings and the notifications history stay.
-- House pattern: SECURITY DEFINER bodies in private, a thin SECURITY INVOKER wrapper in public.

create function private.gr_demo_guard() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_tenant uuid := private.current_tenant();
begin
  if v_tenant is null then raise exception 'not_signed_in' using errcode = '42501'; end if;
  if (select private.current_app_role()) is distinct from 'owner'::public.user_role then
    raise exception 'owner_only' using errcode = '42501';
  end if;
  if not exists (select 1 from public.tenants t where t.id = v_tenant and t.name = 'Galmee Garage Demo' and t.vertical = 'garage') then
    raise exception 'not_demo_tenant' using errcode = '42501';
  end if;
  return v_tenant;
end $$;

-- One scripted job: one part line (when p_item is given) and one labour line making up p_total, then payment and debt.
create function private.gr_demo_job(
  p_tenant uuid, p_no int, p_vehicle uuid, p_customer uuid, p_mechanic uuid, p_complaint text, p_status text,
  p_opened timestamptz, p_item uuid, p_total numeric, p_paid numeric
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_job uuid; v_batch uuid; v_price numeric := 0; v_line uuid; v_pay uuid; v_done timestamptz;
begin
  v_done := case when p_status in ('ready', 'delivered') then p_opened + interval '6 hours' end;
  insert into public.gr_job_cards(tenant_id, job_no, vehicle_id, customer_id, mechanic_id, complaint, work_done, odometer_km,
                                  status, opened_at, ready_at, delivered_at, created_by)
  values (p_tenant, p_no, p_vehicle, p_customer, p_mechanic, p_complaint,
          case when v_done is not null then 'Replaced parts and road tested' end, 60000 + p_no * 1370, p_status, p_opened,
          v_done, case when p_status = 'delivered' then p_opened + interval '8 hours' end, null)
  returning id into v_job;
  if p_total > 0 then
    if p_item is not null then
      select i.price into v_price from public.items i where i.id = p_item and i.tenant_id = p_tenant;
      select b.id into v_batch from public.stock_batches b where b.item_id = p_item and b.tenant_id = p_tenant and b.qty >= 1 limit 1;
      update public.stock_batches set qty = qty - 1 where id = v_batch;
      insert into public.gr_job_parts(tenant_id, job_id, item_id, qty, unit_price, created_at, created_by)
      values (p_tenant, v_job, p_item, 1, v_price, p_opened, null) returning id into v_line;
      insert into public.stock_movements(tenant_id, item_id, batch_id, type, qty, reason, ref_table, ref_id, user_id, created_at)
      values (p_tenant, p_item, v_batch, 'out', 1, 'job', 'gr_job_parts', v_line, null, p_opened);
    end if;
    insert into public.gr_job_labour(tenant_id, job_id, mechanic_id, description, amount, created_at, created_by)
    values (p_tenant, v_job, p_mechanic, 'Labour', p_total - v_price, p_opened, null);
    perform private.gr_recalc(v_job);
  end if;
  if p_paid > 0 then
    insert into public.payments(tenant_id, customer_id, amount, method, ref_table, ref_id, user_id, created_at)
    values (p_tenant, p_customer, p_paid, 'cash', 'gr_job_cards', v_job, null, coalesce(v_done, p_opened)) returning id into v_pay;
    insert into public.gr_job_payments(tenant_id, job_id, payment_id, amount, method, created_at, created_by)
    values (p_tenant, v_job, v_pay, p_paid, 'cash', coalesce(v_done, p_opened), null);
    update public.gr_job_cards set paid_total = p_paid where id = v_job;
  end if;
  if p_status = 'delivered' and p_total > p_paid then
    update public.gr_job_cards set debt_posted = p_total - p_paid where id = v_job;
    insert into public.credit_ledger(tenant_id, customer_id, type, amount, ref_table, ref_id, user_id, created_at)
    values (p_tenant, p_customer, 'debt', p_total - p_paid, 'gr_job_cards', v_job, null, p_opened + interval '8 hours');
  end if;
  return v_job;
end $$;

create function private.gr_demo_reset() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant uuid := private.gr_demo_guard();
  v_now timestamptz := date_trunc('hour', now());
  m uuid[]; c uuid[]; v uuid[]; it uuid[]; v_id uuid; i int; k int;
  mech_names text[] := array['Mesfin Getachew', 'Abdi Roba', 'Yared Teshome', 'Fuad Hussen'];
  owners text[] := array['Abebe Tadesse', 'Chaltu Bulti', 'Tesfaye Ayana', 'Hana Hailu', 'Bekele Wolde', 'Meron Tola', 'Gemechu Desta',
                         'Sara Negash', 'Dawit Fikadu', 'Lemlem Mekonnen', 'Tolosa Tadesse', 'Almaz Bulti', 'Yonas Ayana', 'Biftu Hailu'];
  plates text[] := array['3-AA 24680', '2-OR 45821', '3-B 22310', '1-AA 90011', '3-OR 11872', '2-AA 33019', '3-SN 51207',
                         '2-OR 70334', '3-AA 61542', '1-OR 28765', '3-AA 40418', '2-OR 19903', '3-AA 77120', '2-SN 36651'];
  makes text[] := array['Toyota', 'Isuzu', 'Toyota', 'Hyundai', 'Suzuki', 'Nissan', 'Toyota', 'Mitsubishi', 'Isuzu', 'Toyota', 'Suzuki', 'Hyundai', 'Nissan', 'Toyota'];
  models text[] := array['Corolla', 'D-Max', 'Vitz', 'Tucson', 'Dzire', 'Sunny', 'Hilux', 'L200', 'NPR', 'Land Cruiser', 'Alto', 'i10', 'Navara', 'Yaris'];
  parts text[][] := array[['Oil filter', 'የዘይት ማጣሪያ', '350'], ['Air filter', 'የአየር ማጣሪያ', '420'], ['Brake pad set', 'የብሬክ ፓድ', '1450'],
                          ['Spark plug', 'ሻማ', '90'], ['Engine oil 4L', 'የሞተር ዘይት 4 ሊትር', '2400'], ['Fan belt', 'ቀበቶ', '300'],
                          ['Radiator hose', 'የራዲያተር ቱቦ', '650'], ['Shock absorber', 'ሾክ', '3200'], ['Wheel bearing', 'ቢርንግ', '1100'],
                          ['Clutch plate', 'ክላች', '4800'], ['Timing belt', 'ታይሚንግ ቀበቶ', '1900'], ['Headlight bulb', 'የፊት መብራት አምፑል', '250'],
                          ['Wiper blade', 'መጥረጊያ', '280'], ['Tie rod end', 'ታይ ሮድ', '950'], ['Water pump', 'የውሃ ፓምፕ', '2600'], ['Brake fluid', 'የብሬክ ፈሳሽ', '380']];
  complaints text[] := array['Brakes squeal when stopping', 'Engine oil service due', 'Car pulls to the right', 'Overheats on the hill',
                             'Clutch slipping', 'Knocking from front suspension', 'Hard to start in the morning', 'Vibration at speed'];
begin
  -- 1. Remove what the app or an earlier load wrote for this business (children first).
  delete from public.gr_status_links where tenant_id = v_tenant;
  delete from public.gr_service_plans where tenant_id = v_tenant;
  delete from public.gr_job_payments where tenant_id = v_tenant;
  delete from public.gr_job_labour where tenant_id = v_tenant;
  delete from public.gr_job_parts where tenant_id = v_tenant;
  delete from public.gr_job_cards where tenant_id = v_tenant;
  delete from public.gr_vehicles where tenant_id = v_tenant;
  delete from public.gr_mechanics where tenant_id = v_tenant;
  if to_regclass('public.payment_events') is not null then
    execute 'delete from public.payment_events where tenant_id = $1' using v_tenant;
  end if;
  delete from public.credit_ledger where tenant_id = v_tenant;
  delete from public.payments where tenant_id = v_tenant;
  delete from public.stock_movements where tenant_id = v_tenant;
  delete from public.sale_lines where tenant_id = v_tenant;
  delete from public.sales where tenant_id = v_tenant;
  delete from public.stock_batches where tenant_id = v_tenant;
  if to_regclass('public.bot_link_codes') is not null then
    execute 'delete from public.bot_link_codes where tenant_id = $1 and customer_id is not null' using v_tenant;
  end if;
  if to_regclass('public.bot_links') is not null then
    execute 'delete from public.bot_links where tenant_id = $1 and customer_id is not null' using v_tenant;
  end if;
  delete from public.customers where tenant_id = v_tenant;
  delete from public.items where tenant_id = v_tenant;

  -- 2. Mechanics, parts with stock, cars and owners.
  for i in 1..4 loop
    insert into public.gr_mechanics(tenant_id, name, phone) values (v_tenant, mech_names[i], '0900000' || (300 + i)) returning id into v_id;
    m := m || v_id;
  end loop;
  for i in 1..16 loop
    insert into public.items(tenant_id, sku, name_en, name_am, name_om, unit, price, cost, reorder_level)
    values (v_tenant, 'GR-' || lpad(i::text, 2, '0'), parts[i][1], parts[i][2], parts[i][1], 'pc', parts[i][3]::numeric,
            round(parts[i][3]::numeric * 0.65), 4)
    returning id into v_id;
    it := it || v_id;
    insert into public.stock_batches(tenant_id, item_id, batch_no, qty, cost) values (v_tenant, v_id, 'DEMO', 30, round(parts[i][3]::numeric * 0.65))
    returning id into v_id;
    insert into public.stock_movements(tenant_id, item_id, batch_id, type, qty, reason, user_id, created_at)
    values (v_tenant, it[i], v_id, 'in', 30, 'demo', null, v_now - interval '70 days');
  end loop;
  for i in 1..14 loop
    insert into public.customers(tenant_id, name, phone) values (v_tenant, owners[i], '0900000' || (310 + i)) returning id into v_id;
    c := c || v_id;
    insert into public.gr_vehicles(tenant_id, plate, customer_id, make, model, year, color)
    values (v_tenant, plates[i], v_id, makes[i], models[i], 2008 + i, (array['White', 'Silver', 'Blue', 'Black', 'Red'])[1 + i % 5])
    returning id into v_id;
    v := v || v_id;
  end loop;

  -- 3. Two months of paid work: 24 jobs on cars 10-14 and the demo plate's two earlier visits.
  k := 0;
  for i in 1..24 loop
    k := k + 1;
    perform private.gr_demo_job(v_tenant, k, v[10 + i % 5], c[10 + i % 5], m[1 + i % 4], complaints[1 + i % 8], 'delivered',
                                v_now - make_interval(days => 62 - (i * 5) / 2), it[1 + i % 16],
                                1200 + ((i * 370) % 4000) / 50 * 50 + parts[1 + i % 16][3]::numeric, 1200 + ((i * 370) % 4000) / 50 * 50 + parts[1 + i % 16][3]::numeric);
  end loop;
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[1], c[1], m[1], 'Engine oil service due', 'delivered', v_now - interval '50 days', it[1], 1600, 1600);
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[1], c[1], m[2], 'Brakes squeal when stopping', 'delivered', v_now - interval '20 days', it[3], 2950, 2950);

  -- 4. Handed over on credit: 12,000 + 8,500 + 4,000 still owed.
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[2], c[2], m[3], 'Clutch slipping', 'delivered', v_now - interval '25 days', it[10], 15000, 3000);
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[3], c[3], m[1], 'Knocking from front suspension', 'delivered', v_now - interval '9 days', it[8], 8500, 0);
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[4], c[4], m[4], 'Overheats on the hill', 'delivered', v_now - interval '2 days', it[15], 6500, 2500);

  -- 5. In the yard now: 0 + 1,800 + 2,200 + 1,500 + 900 + 3,600 = 10,000 of work, nothing paid yet.
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[7], c[7], m[2], 'Gearbox oil leak', 'waiting_parts', v_now - interval '10 days', it[7], 1500, 0);
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[8], c[8], m[3], 'Alternator not charging', 'waiting_parts', v_now - interval '3 days', it[1], 900, 0);
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[9], c[9], m[4], 'Engine oil service due', 'ready', v_now - interval '1 day', it[5], 3600, 0);
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[6], c[6], m[1], 'Car pulls to the right', 'in_progress', v_now - interval '1 day', it[14], 1800, 0);
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[1], c[1], m[2], 'Vibration at speed', 'in_progress', v_now - interval '2 hours', it[9], 2200, 0);
  k := k + 1; perform private.gr_demo_job(v_tenant, k, v[5], c[5], null, 'Hard to start in the morning', 'open', v_now - interval '1 hour', null, 0, 0);
  return k;
end $$;

revoke all on function private.gr_demo_guard() from public, anon;
grant execute on function private.gr_demo_guard() to authenticated;
revoke all on function private.gr_demo_job(uuid, int, uuid, uuid, uuid, text, text, timestamptz, uuid, numeric, numeric) from public, anon, authenticated;
revoke all on function private.gr_demo_reset() from public, anon;
grant execute on function private.gr_demo_reset() to authenticated;

create function public.gr_demo_reset() returns int
language sql security invoker set search_path = public, private as $$ select private.gr_demo_reset() $$;
revoke all on function public.gr_demo_reset() from public, anon;
grant execute on function public.gr_demo_reset() to authenticated;

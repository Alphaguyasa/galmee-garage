-- gr_import_vehicle: add one car and its owner from an imported list (Excel/CSV), owner or manager only.
-- A plate already in the garage is left as it is ('exists'), so the same file can be imported twice.
-- The owner is matched by phone first (same rule as job intake), otherwise a customer is created.

create function private.gr_import_vehicle(
  p_plate text, p_customer_name text, p_customer_phone text, p_make text, p_model text, p_year int, p_color text
) returns text language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_key text := regexp_replace(upper(coalesce(p_plate, '')), '[^0-9A-Zሀ-፿]', '', 'g');
  v_name text := btrim(coalesce(p_customer_name, ''));
  v_phone text := nullif(btrim(coalesce(p_customer_phone, '')), '');
  v_customer uuid;
begin
  if private.current_app_role() not in ('owner', 'manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if char_length(v_key) < 2 or char_length(btrim(p_plate)) > 20 then raise exception 'bad_plate'; end if;
  if char_length(v_name) < 2 or char_length(v_name) > 120 then raise exception 'customer_required'; end if;
  if v_phone is not null and v_phone !~ '^(\+251|0)[1-9][0-9]{8}$' then raise exception 'bad_phone'; end if;
  if char_length(p_make) > 60 or char_length(p_model) > 60 or char_length(p_color) > 40 then raise exception 'too_long'; end if;
  if p_year is not null and (p_year < 1950 or p_year > 2100) then raise exception 'bad_year'; end if;

  perform pg_advisory_xact_lock(hashtext('gr_plate:' || v_tenant::text || ':' || v_key));
  if exists (select 1 from gr_vehicles where tenant_id = v_tenant and plate_key = v_key) then
    return 'exists';
  end if;

  if v_phone is not null then
    select id into v_customer from customers where tenant_id = v_tenant and phone = v_phone order by created_at limit 1;
  end if;
  if v_customer is null then
    insert into customers(tenant_id, name, phone) values (v_tenant, v_name, v_phone) returning id into v_customer;
  end if;

  insert into gr_vehicles(tenant_id, plate, customer_id, make, model, year, color)
  values (v_tenant, upper(btrim(p_plate)), v_customer, nullif(btrim(p_make), ''), nullif(btrim(p_model), ''), p_year, nullif(btrim(p_color), ''));
  return 'added';
end $$;
revoke all on function private.gr_import_vehicle(text, text, text, text, text, int, text) from public, anon;
grant execute on function private.gr_import_vehicle(text, text, text, text, text, int, text) to authenticated;

create function public.gr_import_vehicle(
  p_plate text, p_customer_name text, p_customer_phone text default null, p_make text default null,
  p_model text default null, p_year int default null, p_color text default null
) returns text language sql security invoker set search_path = public, private as
$$ select private.gr_import_vehicle(p_plate, p_customer_name, p_customer_phone, p_make, p_model, p_year, p_color) $$;
revoke all on function public.gr_import_vehicle(text, text, text, text, text, int, text) from public, anon;
grant execute on function public.gr_import_vehicle(text, text, text, text, text, int, text) to authenticated;

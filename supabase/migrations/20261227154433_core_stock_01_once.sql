-- core_stock_01_once: a delivery, or goods taken off the shelf, sent again after a lost answer counts once.
-- receive_stock and wh_stock_out have no reference of their own. On mobile data the answer is often lost although the
-- goods were booked; the person presses "Save" again and the stock is wrong (and with it the cost of what is sold).
-- Money functions have had p_client_ref for this from the start.
--
-- * Two new functions with a reference, receive_stock_once and wh_stock_out_once. They book through the functions that are
--   there; those stay as they are, so nothing that is live changes until the apps call the new ones.
-- * private.stock_refs remembers each reference with its answer. The same reference for other goods is refused.
-- * Owner and managers only, as before.

create table private.stock_refs (
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  client_ref uuid not null,
  kind text not null check (kind in ('receive', 'out')),
  item_id uuid not null,
  qty numeric not null,
  result text,
  created_at timestamptz not null default now(),
  primary key (tenant_id, client_ref)
);
alter table private.stock_refs enable row level security;
revoke all on private.stock_refs from public, anon, authenticated;

-- Null when this reference is new (it is taken now), else the answer it had. A second call at the same moment waits here
-- until the first one is through.
create function private.core_stock_ref_take(p_ref uuid, p_kind text, p_item uuid, p_qty numeric)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_tenant uuid := private.core_require_tenant();
  r private.stock_refs%rowtype;
begin
  if private.current_app_role() is null or private.current_app_role() not in ('owner', 'manager') then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_ref is null then raise exception 'ref_required' using errcode = '22023'; end if;
  if p_item is null then raise exception 'item_not_found' using errcode = 'P0002'; end if;
  if p_qty is null or p_qty <= 0 then raise exception 'bad_qty' using errcode = '22023'; end if;
  insert into private.stock_refs (tenant_id, client_ref, kind, item_id, qty) values (v_tenant, p_ref, p_kind, p_item, p_qty)
  on conflict do nothing;
  if found then return null; end if;
  select * into r from private.stock_refs x where x.tenant_id = v_tenant and x.client_ref = p_ref;
  if r.kind <> p_kind or r.item_id <> p_item or r.qty <> p_qty then raise exception 'client_ref_reused' using errcode = '22023'; end if;
  return coalesce(r.result, '');
end $$;

create function private.core_stock_ref_done(p_ref uuid, p_result text)
returns void language sql security definer set search_path = '' as $$
  update private.stock_refs set result = p_result where tenant_id = private.core_require_tenant() and client_ref = p_ref and result is null
$$;

create function public.receive_stock_once(p_item uuid, p_qty numeric, p_cost numeric, p_client_ref uuid, p_batch text default null, p_expiry date default null)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_before text := private.core_stock_ref_take(p_client_ref, 'receive', p_item, p_qty);
  v_batch uuid;
begin
  if v_before is not null then return nullif(v_before, '')::uuid; end if;
  v_batch := public.receive_stock(p_item, p_qty, p_cost, p_batch, p_expiry);
  perform private.core_stock_ref_done(p_client_ref, v_batch::text);
  return v_batch;
end $$;

create function public.wh_stock_out_once(p_item uuid, p_qty numeric, p_reason text, p_client_ref uuid)
returns numeric language plpgsql security invoker set search_path = '' as $$
declare
  v_before text := private.core_stock_ref_take(p_client_ref, 'out', p_item, p_qty);
  v_left numeric;
begin
  if v_before is not null then return nullif(v_before, '')::numeric; end if;
  v_left := public.wh_stock_out(p_item, p_qty, p_reason);
  perform private.core_stock_ref_done(p_client_ref, v_left::text);
  return v_left;
end $$;

revoke all on function private.core_stock_ref_take(uuid, text, uuid, numeric) from public, anon;
revoke all on function private.core_stock_ref_done(uuid, text) from public, anon;
revoke all on function public.receive_stock_once(uuid, numeric, numeric, uuid, text, date) from public, anon;
revoke all on function public.wh_stock_out_once(uuid, numeric, text, uuid) from public, anon;
grant execute on function private.core_stock_ref_take(uuid, text, uuid, numeric) to authenticated;
grant execute on function private.core_stock_ref_done(uuid, text) to authenticated;
grant execute on function public.receive_stock_once(uuid, numeric, numeric, uuid, text, date) to authenticated;
grant execute on function public.wh_stock_out_once(uuid, numeric, text, uuid) to authenticated;

-- gr_approval_telegram: ask the car's owner on Telegram before doing extra work (GR2 steps 2 and 3).
-- "Front brake pads: 1,800 birr. Shall we add it?" with Yes and No. Needs core_bot_20 (buttons) and gr_approvals.
--
-- * Any member of the garage asks; only for an open job whose customer has linked Telegram to this garage.
-- * The question goes to that one chat and is answered from that chat only: a forwarded message does nothing for others.
--   No function a signed-in person can call writes a Telegram answer; only the bot (service role) does.
-- * First answer wins. After 24 hours, or once the car is handed over, the question can no longer be answered.
--   Nothing runs in the background for this: a pending question past expires_at simply counts as expired.
-- * The answer goes to the owner of the garage and to the person who asked, when they have linked Telegram.

alter table public.gr_approvals
  add column chat_id text check (chat_id ~ '^-?[0-9]{1,20}$'),
  add column lang text check (lang in ('am', 'om', 'en')),
  add column expires_at timestamptz,
  add constraint gr_approvals_telegram_check check ((mode = 'telegram') = (chat_id is not null and lang is not null and expires_at is not null)),
  add constraint gr_approvals_pending_check check (status not in ('pending', 'expired') or mode = 'telegram');
-- The chat number is for the bot; people of the garage see that a question was asked, not where it went.
revoke select on public.gr_approvals from authenticated;
grant select (id, tenant_id, job_id, body, amount, mode, status, note, part_id, labour_id, client_ref, created_by, created_by_name,
  created_at, decided_at, cancelled_by, cancelled_at, lang, expires_at) on public.gr_approvals to authenticated;

create function private.gr_esc(p text) returns text language sql immutable set search_path = '' as $$
  select replace(replace(replace(coalesce(p, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;')
$$;
create function private.gr_birr(p numeric, p_lang text) returns text language sql immutable set search_path = '' as $$
  select case when p = trunc(p) then to_char(p, 'FM999,999,999,990') else to_char(p, 'FM999,999,999,990.00') end || case p_lang when 'am' then ' ብር' else ' ETB' end
$$;
revoke all on function private.gr_esc(text) from public, anon, authenticated;
revoke all on function private.gr_birr(numeric, text) from public, anon, authenticated;

create function private.gr_request_approval(p_job uuid, p_body text, p_amount numeric, p_client_ref uuid)
returns uuid language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_job gr_job_cards%rowtype;
  v_link record;
  v_id uuid;
  v_plate text;
  v_text text;
begin
  if p_client_ref is not null then
    select id into v_id from gr_approvals where tenant_id = v_tenant and client_ref = p_client_ref;
    if found then return v_id; end if;
  end if;
  if coalesce(char_length(btrim(p_body)), 0) not between 3 and 200 then raise exception 'description_required'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000 then raise exception 'bad_amount'; end if;
  v_job := private.gr_lock_job(p_job, v_tenant);
  if v_job.status in ('delivered', 'cancelled') then raise exception 'job_closed'; end if;
  select l.chat_id, l.lang into v_link from bot_links l
    where l.tenant_id = v_tenant and l.kind = 'customer' and l.customer_id = v_job.customer_id and l.active
    order by l.created_at desc limit 1;
  if not found then raise exception 'customer_not_linked'; end if;
  if (select count(*) from gr_approvals a where a.tenant_id = v_tenant and a.job_id = p_job and a.status = 'pending' and a.expires_at > now()) >= 10 then
    raise exception 'too_many_pending';
  end if;
  insert into gr_approvals (tenant_id, job_id, body, amount, mode, status, client_ref, created_by, created_by_name, chat_id, lang, expires_at)
  values (v_tenant, p_job, btrim(p_body), round(p_amount, 2), 'telegram', 'pending', p_client_ref, auth.uid(),
          (select full_name from profiles where user_id = auth.uid()), v_link.chat_id, v_link.lang, now() + interval '24 hours')
  returning id into v_id;
  select plate into v_plate from gr_vehicles where id = v_job.vehicle_id and tenant_id = v_tenant;
  v_text := '<b>' || private.gr_esc((select name from tenants where id = v_tenant)) || '</b> · ' || private.gr_esc(v_plate) || E'\n'
    || private.gr_esc(btrim(p_body)) || case v_link.lang when 'am' then '፦ ' else ': ' end || private.gr_birr(round(p_amount, 2), v_link.lang) || E'\n'
    || case v_link.lang when 'am' then 'እንጨምር?' when 'om' then 'Ni daballuu?' else 'Shall we add it?' end;
  perform private.bot_queue_buttons(v_tenant, v_link.chat_id, v_text, jsonb_build_array(jsonb_build_array(
    jsonb_build_object('text', case v_link.lang when 'am' then '✅ አዎ' when 'om' then '✅ Eeyyee' else '✅ Yes' end, 'data', 'apv:' || v_id || ':y'),
    jsonb_build_object('text', case v_link.lang when 'am' then '❌ አይ' when 'om' then '❌ Lakki' else '❌ No' end, 'data', 'apv:' || v_id || ':n'))), 'customer');
  return v_id;
end $$;

-- For galmee-bot only: the answer pressed in a chat. Never says more than the chat may know:
-- 'invalid' covers a wrong chat, an unknown question, a cancelled one and an unlinked customer alike.
create function public.gr_decide_approval(p_approval uuid, p_chat text, p_yes boolean)
returns jsonb language plpgsql security definer set search_path = public, private as $$
declare
  v_row gr_approvals%rowtype;
  v_job gr_job_cards%rowtype;
  v_plate text;
  l record;
begin
  if p_approval is null or p_chat is null or p_yes is null then return jsonb_build_object('result', 'invalid'); end if;
  select * into v_row from gr_approvals where id = p_approval and mode = 'telegram' and chat_id = p_chat for update;
  if not found or v_row.status = 'cancelled' then return jsonb_build_object('result', 'invalid'); end if;
  if v_row.status in ('approved', 'declined') then
    return jsonb_build_object('result', 'already', 'status', v_row.status, 'decided_at', v_row.decided_at);
  end if;
  select * into v_job from gr_job_cards where id = v_row.job_id and tenant_id = v_row.tenant_id;
  if v_row.status = 'expired' or v_row.expires_at <= now() or v_job.status in ('delivered', 'cancelled') then
    update gr_approvals set status = 'expired' where id = v_row.id and status = 'pending';
    return jsonb_build_object('result', 'expired');
  end if;
  if not exists (select 1 from bot_links b where b.tenant_id = v_row.tenant_id and b.kind = 'customer' and b.customer_id = v_job.customer_id and b.chat_id = p_chat and b.active) then
    return jsonb_build_object('result', 'invalid');
  end if;
  update gr_approvals set status = case when p_yes then 'approved' else 'declined' end, decided_at = now() where id = v_row.id;
  select plate into v_plate from gr_vehicles where id = v_job.vehicle_id and tenant_id = v_row.tenant_id;
  -- The garage hears it at once: its owner, and whoever asked.
  for l in
    select distinct on (b.chat_id) b.chat_id, b.lang from bot_links b
    join profiles p on p.user_id = b.user_id and p.tenant_id = b.tenant_id and p.active
    where b.tenant_id = v_row.tenant_id and b.active and b.chat_id <> p_chat
      and ((b.kind = 'owner' and p.role = 'owner') or (b.kind in ('owner', 'staff') and b.user_id = v_row.created_by))
    order by b.chat_id, b.created_at desc
  loop
    perform private.bot_queue_notification(v_row.tenant_id, 'telegram', l.chat_id,
      case when p_yes then '✅ ' else '❌ ' end || '<b>' || private.gr_esc(v_plate) || '</b> '
      || case l.lang when 'am' then case when p_yes then 'ደንበኛው ተስማምቷል፦ ' else 'ደንበኛው አልተስማማም፦ ' end
                     when 'om' then case when p_yes then 'Maamilli walii gale: ' else 'Maamilli walii hin galle: ' end
                     else case when p_yes then 'The customer agreed: ' else 'The customer said no: ' end end
      || private.gr_esc(v_row.body) || ', ' || private.gr_birr(v_row.amount, l.lang));
  end loop;
  return jsonb_build_object('result', case when p_yes then 'approved' else 'declined' end, 'decided_at', now());
end $$;
revoke all on function public.gr_decide_approval(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.gr_decide_approval(uuid, text, boolean) to service_role;

-- Whether the ask button can be offered for this job's customer (never the chat itself).
create function private.gr_customer_linked(p_job uuid) returns boolean
language sql stable security definer set search_path = public, private as $$
  select exists (select 1 from gr_job_cards j join bot_links l on l.tenant_id = j.tenant_id and l.kind = 'customer' and l.customer_id = j.customer_id and l.active
    where j.id = p_job and j.tenant_id = private.current_tenant())
$$;

create function public.gr_request_approval(p_job uuid, p_body text, p_amount numeric, p_client_ref uuid default null)
returns uuid language sql security invoker set search_path = public, private as $$ select private.gr_request_approval(p_job, p_body, p_amount, p_client_ref) $$;
create function public.gr_customer_linked(p_job uuid)
returns boolean language sql stable security invoker set search_path = public, private as $$ select private.gr_customer_linked(p_job) $$;
revoke all on function private.gr_request_approval(uuid, text, numeric, uuid) from public, anon;
revoke all on function private.gr_customer_linked(uuid) from public, anon;
revoke all on function public.gr_request_approval(uuid, text, numeric, uuid) from public, anon;
revoke all on function public.gr_customer_linked(uuid) from public, anon;
grant execute on function private.gr_request_approval(uuid, text, numeric, uuid) to authenticated;
grant execute on function private.gr_customer_linked(uuid) to authenticated;
grant execute on function public.gr_request_approval(uuid, text, numeric, uuid) to authenticated;
grant execute on function public.gr_customer_linked(uuid) to authenticated;

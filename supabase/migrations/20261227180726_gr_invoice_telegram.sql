-- gr_invoice_telegram: the invoice of a job goes to the customer's Telegram from the garage's bot, by itself when the car is
-- handed over, and again with one tap. Needs gr_approval_telegram (live).
--
-- * Only to a customer who connected Telegram to this garage. Nobody else gets anything, and no SMS is queued.
-- * The app builds the text from the stored job; here it is made safe for Telegram, and must name the job's own number.
-- * By itself once per job; by hand until three have been sent in all. Every send is kept: who, when.
-- * Any member of the garage may send, as with printing. No existing table or function changes.

create table public.gr_invoice_sends (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  job_id uuid not null,
  auto boolean not null default false,
  notification_id uuid references public.notifications(id) on delete set null,
  sent_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (tenant_id, job_id) references public.gr_job_cards(tenant_id, id) on delete cascade
);
create index gr_invoice_sends_job_idx on public.gr_invoice_sends (tenant_id, job_id);
create index gr_invoice_sends_notification_idx on public.gr_invoice_sends (notification_id);
alter table public.gr_invoice_sends enable row level security;
revoke all on public.gr_invoice_sends from public, anon, authenticated;
grant select on public.gr_invoice_sends to authenticated;
create policy gr_invoice_sends_sel on public.gr_invoice_sends for select to authenticated using (tenant_id = (select private.current_tenant()));

-- The language of the customer's chat and how often this invoice went out; null when the customer has not connected Telegram.
create function private.gr_invoice_chat(p_job uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('lang', l.lang, 'sends', (select count(*) from public.gr_invoice_sends s where s.tenant_id = j.tenant_id and s.job_id = j.id))
    from public.gr_job_cards j
    join public.bot_links l on l.tenant_id = j.tenant_id and l.kind = 'customer' and l.customer_id = j.customer_id and l.active
   where j.id = p_job and j.tenant_id = (select private.current_tenant())
   order by l.created_at desc limit 1
$$;

create function private.gr_queue_invoice(p_job uuid, p_body text, p_auto boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_job public.gr_job_cards%rowtype;
  v_chat text; v_note uuid;
begin
  v_job := private.gr_lock_job(p_job, v_tenant);
  if v_job.status = 'cancelled' then raise exception 'job_closed'; end if;
  if p_body is null or char_length(p_body) > 3000 or p_body !~ ('(^|\D)' || v_job.job_no || '(\D|$)') then raise exception 'bad_body' using errcode = '22023'; end if;
  select l.chat_id into v_chat from public.bot_links l
   where l.tenant_id = v_tenant and l.kind = 'customer' and l.customer_id = v_job.customer_id and l.active
   order by l.created_at desc limit 1;
  if not found then
    if p_auto then return false; end if;
    raise exception 'customer_not_linked';
  end if;
  -- the job is locked: two taps come one after the other
  if p_auto and exists (select 1 from public.gr_invoice_sends s where s.tenant_id = v_tenant and s.job_id = p_job and s.auto) then return false; end if;
  if (select count(*) from public.gr_invoice_sends s where s.tenant_id = v_tenant and s.job_id = p_job) >= 3 then
    if p_auto then return false; end if;
    raise exception 'send_limit';
  end if;
  v_note := private.bot_queue_notification(v_tenant, 'telegram', v_chat, private.gr_esc(p_body));
  insert into public.gr_invoice_sends (tenant_id, job_id, auto, notification_id) values (v_tenant, p_job, coalesce(p_auto, false), v_note);
  return true;
end $$;

create function public.gr_invoice_chat(p_job uuid) returns jsonb language sql stable security invoker set search_path = '' as $$ select private.gr_invoice_chat(p_job) $$;
create function public.gr_queue_invoice(p_job uuid, p_body text, p_auto boolean default false) returns boolean language sql security invoker set search_path = '' as $$ select private.gr_queue_invoice(p_job, p_body, p_auto) $$;

do $$
declare f text;
begin
  foreach f in array array['private.gr_invoice_chat(uuid)', 'private.gr_queue_invoice(uuid,text,boolean)', 'public.gr_invoice_chat(uuid)', 'public.gr_queue_invoice(uuid,text,boolean)'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  if to_regprocedure('private.apply_write_locks()') is not null then perform private.apply_write_locks(); end if;
  if to_regprocedure('private.apply_hold_policies()') is not null then perform private.apply_hold_policies(); end if;
end $$;

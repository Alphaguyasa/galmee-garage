-- gr_approvals: extra work the customer agreed to (GR2, the part that needs no bot).
-- "Front brake pads, 1,800 birr: approved by phone, spoke to Sara" with the staff member's name and the time, kept on
-- the job and printed on the invoice. One approval is one question with one amount.
-- The Telegram buttons of GR2 come later on the same table (mode 'telegram'); no function here can write that mode.
--
-- * Any member of the garage records what the customer said (yes or no); a note with who they spoke to is required.
-- * A recorded answer is never edited. The owner or a manager can cancel a wrong entry; it stays visible as cancelled.
-- * An approval can be tied to the part or labour line it covers (one line per approval, one approval per line).

create table public.gr_approvals (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  job_id uuid not null,
  body text not null check (char_length(btrim(body)) between 3 and 200),
  amount numeric(12,2) not null check (amount > 0),
  mode text not null default 'manual' check (mode in ('manual', 'telegram')),
  status text not null check (status in ('pending', 'approved', 'declined', 'expired', 'cancelled')),
  note text check (char_length(note) <= 200),
  part_id uuid references public.gr_job_parts(id) on delete set null,
  labour_id uuid references public.gr_job_labour(id) on delete set null,
  client_ref uuid,
  created_by uuid default auth.uid(),
  created_by_name text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  cancelled_by uuid,
  cancelled_at timestamptz,
  unique (tenant_id, client_ref),
  constraint gr_approvals_one_line check (part_id is null or labour_id is null),
  constraint gr_approvals_manual_note check (mode <> 'manual' or char_length(btrim(note)) >= 2),
  foreign key (tenant_id, job_id) references public.gr_job_cards(tenant_id, id) on delete cascade
);
create index gr_approvals_job_idx on public.gr_approvals (tenant_id, job_id, created_at);
create unique index gr_approvals_part_idx on public.gr_approvals (part_id) where part_id is not null and status <> 'cancelled';
create unique index gr_approvals_labour_idx on public.gr_approvals (labour_id) where labour_id is not null and status <> 'cancelled';

alter table public.gr_approvals enable row level security;
revoke all on public.gr_approvals from anon;
revoke insert, update, delete, truncate on public.gr_approvals from authenticated;
create policy gr_approvals_sel on public.gr_approvals for select to authenticated
  using (tenant_id = (select private.current_tenant()));

create function private.gr_log_approval(p_job uuid, p_body text, p_amount numeric, p_approved boolean, p_note text, p_client_ref uuid)
returns uuid language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_job gr_job_cards%rowtype;
  v_id uuid;
begin
  if p_client_ref is not null then
    select id into v_id from gr_approvals where tenant_id = v_tenant and client_ref = p_client_ref;
    if found then return v_id; end if;
  end if;
  if coalesce(char_length(btrim(p_body)), 0) not between 3 and 200 then raise exception 'description_required'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000 then raise exception 'bad_amount'; end if;
  if p_approved is null then raise exception 'bad_answer'; end if;
  if coalesce(char_length(btrim(p_note)), 0) not between 2 and 200 then raise exception 'note_required'; end if;
  v_job := private.gr_lock_job(p_job, v_tenant);
  if v_job.status in ('delivered', 'cancelled') then raise exception 'job_closed'; end if;
  insert into gr_approvals (tenant_id, job_id, body, amount, mode, status, note, client_ref, created_by, created_by_name, decided_at)
  values (v_tenant, p_job, btrim(p_body), round(p_amount, 2), 'manual', case when p_approved then 'approved' else 'declined' end,
          btrim(p_note), p_client_ref, auth.uid(), (select full_name from profiles where user_id = auth.uid()), now())
  returning id into v_id;
  return v_id;
end $$;

create function private.gr_link_approval(p_approval uuid, p_part uuid, p_labour uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_row gr_approvals%rowtype;
begin
  if (p_part is null) = (p_labour is null) then raise exception 'bad_line'; end if;
  select * into v_row from gr_approvals where id = p_approval and tenant_id = v_tenant for update;
  if not found then raise exception 'approval_not_found'; end if;
  if v_row.status <> 'approved' then raise exception 'not_approved'; end if;
  if exists (select 1 from gr_job_cards where id = v_row.job_id and tenant_id = v_tenant and status in ('delivered', 'cancelled')) then
    raise exception 'job_closed';
  end if;
  if p_part is not null and not exists (
    select 1 from gr_job_parts where id = p_part and tenant_id = v_tenant and job_id = v_row.job_id and reversed_at is null) then
    raise exception 'part_not_found';
  end if;
  if p_labour is not null and not exists (
    select 1 from gr_job_labour where id = p_labour and tenant_id = v_tenant and job_id = v_row.job_id and reversed_at is null) then
    raise exception 'labour_not_found';
  end if;
  begin
    update gr_approvals set part_id = p_part, labour_id = p_labour where id = p_approval;
  exception when unique_violation then raise exception 'line_has_approval';
  end;
end $$;

create function private.gr_cancel_approval(p_approval uuid)
returns void language plpgsql security definer set search_path = public, private as $$
declare v_tenant uuid := private.gr_require_tenant();
begin
  if private.current_app_role() not in ('owner', 'manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  update gr_approvals set status = 'cancelled', cancelled_by = auth.uid(), cancelled_at = now()
  where id = p_approval and tenant_id = v_tenant and status <> 'cancelled';
  if not found then raise exception 'approval_not_found'; end if;
end $$;

revoke all on function private.gr_log_approval(uuid, text, numeric, boolean, text, uuid) from public, anon;
revoke all on function private.gr_link_approval(uuid, uuid, uuid) from public, anon;
revoke all on function private.gr_cancel_approval(uuid) from public, anon;
grant execute on function private.gr_log_approval(uuid, text, numeric, boolean, text, uuid) to authenticated;
grant execute on function private.gr_link_approval(uuid, uuid, uuid) to authenticated;
grant execute on function private.gr_cancel_approval(uuid) to authenticated;

create function public.gr_log_approval(p_job uuid, p_body text, p_amount numeric, p_approved boolean, p_note text, p_client_ref uuid default null)
returns uuid language sql security invoker set search_path = public, private as
$$ select private.gr_log_approval(p_job, p_body, p_amount, p_approved, p_note, p_client_ref) $$;
create function public.gr_link_approval(p_approval uuid, p_part uuid default null, p_labour uuid default null)
returns void language sql security invoker set search_path = public, private as
$$ select private.gr_link_approval(p_approval, p_part, p_labour) $$;
create function public.gr_cancel_approval(p_approval uuid)
returns void language sql security invoker set search_path = public, private as
$$ select private.gr_cancel_approval(p_approval) $$;
revoke all on function public.gr_log_approval(uuid, text, numeric, boolean, text, uuid) from public, anon;
revoke all on function public.gr_link_approval(uuid, uuid, uuid) from public, anon;
revoke all on function public.gr_cancel_approval(uuid) from public, anon;
grant execute on function public.gr_log_approval(uuid, text, numeric, boolean, text, uuid) to authenticated;
grant execute on function public.gr_link_approval(uuid, uuid, uuid) to authenticated;
grant execute on function public.gr_cancel_approval(uuid) to authenticated;

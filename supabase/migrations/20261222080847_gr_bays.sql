-- gr_bays: lift/bay scheduler. A garage lists its lifts and bays, and books a bay for a time
-- slot (optionally for a job), like a room. Bookings never overlap on the same bay: the
-- booking call locks the bay row and checks, so two phones booking at once cannot both win.
-- Writes to bookings only through the RPCs below; bays are added and switched off by the
-- owner or manager.

create table public.gr_bays (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 40),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, id),
  constraint gr_bays_name unique (tenant_id, name)
);

alter table public.gr_bays enable row level security;
revoke all on public.gr_bays from anon;
revoke truncate, delete on public.gr_bays from authenticated;

create policy gr_bays_sel on public.gr_bays for select to authenticated
  using (tenant_id = (select private.current_tenant()));
create policy gr_bays_ins on public.gr_bays for insert to authenticated
  with check (tenant_id = (select private.current_tenant()) and (select private.current_app_role()) in ('owner','manager'));
create policy gr_bays_upd on public.gr_bays for update to authenticated
  using (tenant_id = (select private.current_tenant()) and (select private.current_app_role()) in ('owner','manager'))
  with check (tenant_id = (select private.current_tenant()));

create table public.gr_bay_bookings (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  bay_id uuid not null,
  job_id uuid,
  note text check (note is null or length(note) <= 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  cancelled_at timestamptz,
  cancelled_by uuid,
  constraint gr_bay_bookings_span check (ends_at > starts_at and ends_at <= starts_at + interval '12 hours'),
  foreign key (tenant_id, bay_id) references public.gr_bays(tenant_id, id) on delete cascade,
  foreign key (tenant_id, job_id) references public.gr_job_cards(tenant_id, id) on delete cascade
);
create index gr_bay_bookings_bay_idx on public.gr_bay_bookings (tenant_id, bay_id, starts_at) where cancelled_at is null;
create index gr_bay_bookings_job_idx on public.gr_bay_bookings (job_id) where job_id is not null;

alter table public.gr_bay_bookings enable row level security;
revoke all on public.gr_bay_bookings from anon;
revoke insert, update, delete, truncate on public.gr_bay_bookings from authenticated;

create policy gr_bay_bookings_sel on public.gr_bay_bookings for select to authenticated
  using (tenant_id = (select private.current_tenant()));

-- Book a bay. Any member of the garage may book; the slot must be at most 12 hours, end
-- after it starts, and not start more than a day ago. Raises bay_taken when it overlaps a
-- live booking on the same bay (touching end to start is fine).
create or replace function private.gr_book_bay(p_bay uuid, p_starts timestamptz, p_ends timestamptz, p_job uuid, p_note text)
returns uuid
language plpgsql
security definer
set search_path = public, private
as $f$
declare
  v_tenant uuid := private.current_tenant();
  v_id uuid;
begin
  if v_tenant is null then raise exception 'not_in_tenant'; end if;
  if p_starts is null or p_ends is null or p_ends <= p_starts or p_ends > p_starts + interval '12 hours'
     or p_starts < now() - interval '1 day' then
    raise exception 'bad_time';
  end if;
  if p_note is not null and length(p_note) > 120 then raise exception 'bad_note'; end if;
  perform 1 from gr_bays where id = p_bay and tenant_id = v_tenant and active for update;
  if not found then raise exception 'not_found'; end if;
  if p_job is not null and not exists (select 1 from gr_job_cards where id = p_job and tenant_id = v_tenant) then
    raise exception 'not_found';
  end if;
  if exists (
    select 1 from gr_bay_bookings b
    where b.tenant_id = v_tenant and b.bay_id = p_bay and b.cancelled_at is null
      and b.starts_at < p_ends and b.ends_at > p_starts
  ) then
    raise exception 'bay_taken';
  end if;
  insert into gr_bay_bookings(tenant_id, bay_id, job_id, note, starts_at, ends_at, created_by)
  values (v_tenant, p_bay, p_job, nullif(trim(p_note), ''), p_starts, p_ends, auth.uid())
  returning id into v_id;
  return v_id;
end;
$f$;
revoke all on function private.gr_book_bay(uuid, timestamptz, timestamptz, uuid, text) from public, anon;
grant execute on function private.gr_book_bay(uuid, timestamptz, timestamptz, uuid, text) to authenticated;

create or replace function public.gr_book_bay(p_bay uuid, p_starts timestamptz, p_ends timestamptz, p_job uuid default null, p_note text default null)
returns uuid
language sql
security invoker
set search_path = public, private
as $f$ select private.gr_book_bay(p_bay, p_starts, p_ends, p_job, p_note) $f$;
revoke all on function public.gr_book_bay(uuid, timestamptz, timestamptz, uuid, text) from public, anon;
grant execute on function public.gr_book_bay(uuid, timestamptz, timestamptz, uuid, text) to authenticated;

-- Cancel a live booking of this garage (any member: plans in the yard change all day).
create or replace function private.gr_cancel_bay_booking(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public, private
as $f$
declare
  v_tenant uuid := private.current_tenant();
begin
  if v_tenant is null then raise exception 'not_in_tenant'; end if;
  update gr_bay_bookings set cancelled_at = now(), cancelled_by = auth.uid()
  where id = p_id and tenant_id = v_tenant and cancelled_at is null;
  if not found then raise exception 'not_found'; end if;
end;
$f$;
revoke all on function private.gr_cancel_bay_booking(uuid) from public, anon;
grant execute on function private.gr_cancel_bay_booking(uuid) to authenticated;

create or replace function public.gr_cancel_bay_booking(p_id uuid)
returns void
language sql
security invoker
set search_path = public, private
as $f$ select private.gr_cancel_bay_booking(p_id) $f$;
revoke all on function public.gr_cancel_bay_booking(uuid) from public, anon;
grant execute on function public.gr_cancel_bay_booking(uuid) to authenticated;

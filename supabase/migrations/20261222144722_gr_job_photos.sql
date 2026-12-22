-- gr_job_photos: before, during and after photos on the job card (GR1, without the Telegram message).
-- "That scratch was already there" ends when the photo from the morning the car came in is on the card.
--
-- One private bucket, path "<tenant_id>/<job_id>/<uuid>.jpg", JPEG only, 1 MB at most (the app shrinks to about 300 KB).
-- * upload: any member, only into a job of the own garage that is not handed over or cancelled;
-- * read: any member of the garage (the app signs short-lived links); anon gets nothing; no update policy;
-- * a file can be deleted only by owner or manager, and only after its row was marked deleted by gr_delete_job_photo.
-- * photos are evidence: at most 12 per job, none added after hand-over, none removed once money was taken.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gr-job-photos', 'gr-job-photos', false, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table public.gr_job_photos (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null default private.current_tenant() references public.tenants(id) on delete cascade,
  job_id uuid not null,
  stage text not null check (stage in ('before', 'during', 'after')),
  path text not null,
  note text check (char_length(note) <= 120),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  deleted_by uuid,
  deleted_at timestamptz,
  unique (path),
  constraint gr_job_photos_path check (
    split_part(path, '/', 1) = tenant_id::text and split_part(path, '/', 2) = job_id::text
    and path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'),
  foreign key (tenant_id, job_id) references public.gr_job_cards(tenant_id, id) on delete cascade
);
create index gr_job_photos_job_idx on public.gr_job_photos (tenant_id, job_id, created_at);

alter table public.gr_job_photos enable row level security;
revoke all on public.gr_job_photos from anon;
revoke insert, update, delete, truncate on public.gr_job_photos from authenticated;
create policy gr_job_photos_sel on public.gr_job_photos for select to authenticated
  using (tenant_id = (select private.current_tenant()));

create policy gr_job_photos_files_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'gr-job-photos'
    and (storage.foldername(name))[1] = (select private.current_tenant())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$'
    and exists (
      select 1 from public.gr_job_cards j
      where j.tenant_id = (select private.current_tenant()) and j.id::text = (storage.foldername(objects.name))[2]
        and j.status not in ('delivered', 'cancelled'))
  );
create policy gr_job_photos_files_select on storage.objects for select to authenticated
  using (bucket_id = 'gr-job-photos' and (storage.foldername(name))[1] = (select private.current_tenant())::text);
create policy gr_job_photos_files_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'gr-job-photos'
    and (storage.foldername(name))[1] = (select private.current_tenant())::text
    and (select private.current_app_role()) in ('owner', 'manager')
    and exists (
      select 1 from public.gr_job_photos p
      where p.tenant_id = (select private.current_tenant()) and p.path = objects.name and p.deleted_at is not null)
  );

-- Puts an uploaded file on the job card. The same file twice gives the same row (a retry on a bad line is safe).
create function private.gr_add_job_photo(p_job uuid, p_stage text, p_path text, p_note text)
returns uuid language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_job gr_job_cards%rowtype;
  v_id uuid;
begin
  if p_stage is null or p_stage not in ('before', 'during', 'after') then raise exception 'bad_stage'; end if;
  if char_length(p_note) > 120 then raise exception 'bad_note'; end if;
  if p_path is null or split_part(p_path, '/', 1) <> v_tenant::text or split_part(p_path, '/', 2) <> p_job::text
     or p_path !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$' then
    raise exception 'bad_file';
  end if;
  v_job := private.gr_lock_job(p_job, v_tenant);
  select id into v_id from gr_job_photos where tenant_id = v_tenant and path = p_path and deleted_at is null;
  if found then return v_id; end if;
  if v_job.status in ('delivered', 'cancelled') then raise exception 'job_closed'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'gr-job-photos' and name = p_path) then raise exception 'file_missing'; end if;
  if (select count(*) from gr_job_photos where tenant_id = v_tenant and job_id = p_job and deleted_at is null) >= 12 then
    raise exception 'too_many_photos';
  end if;
  insert into gr_job_photos (tenant_id, job_id, stage, path, note, created_by)
  values (v_tenant, p_job, p_stage, p_path, nullif(btrim(p_note), ''), auth.uid()) returning id into v_id;
  return v_id;
end $$;

-- Marks a mistaken photo deleted and returns its path, so the app can remove the file.
create function private.gr_delete_job_photo(p_photo uuid)
returns text language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_photo gr_job_photos%rowtype;
  v_job gr_job_cards%rowtype;
begin
  if private.current_app_role() not in ('owner', 'manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  select * into v_photo from gr_job_photos where id = p_photo and tenant_id = v_tenant and deleted_at is null;
  if not found then raise exception 'photo_not_found'; end if;
  v_job := private.gr_lock_job(v_photo.job_id, v_tenant);
  if v_job.status in ('delivered', 'cancelled') or v_job.paid_total > 0 then raise exception 'photo_locked'; end if;
  update gr_job_photos set deleted_at = now(), deleted_by = auth.uid() where id = p_photo and deleted_at is null;
  return v_photo.path;
end $$;

revoke all on function private.gr_add_job_photo(uuid, text, text, text) from public, anon;
revoke all on function private.gr_delete_job_photo(uuid) from public, anon;
grant execute on function private.gr_add_job_photo(uuid, text, text, text) to authenticated;
grant execute on function private.gr_delete_job_photo(uuid) to authenticated;

create function public.gr_add_job_photo(p_job uuid, p_stage text, p_path text, p_note text default null)
returns uuid language sql security invoker set search_path = public, private as
$$ select private.gr_add_job_photo(p_job, p_stage, p_path, p_note) $$;
create function public.gr_delete_job_photo(p_photo uuid)
returns text language sql security invoker set search_path = public, private as
$$ select private.gr_delete_job_photo(p_photo) $$;
revoke all on function public.gr_add_job_photo(uuid, text, text, text) from public, anon;
revoke all on function public.gr_delete_job_photo(uuid) from public, anon;
grant execute on function public.gr_add_job_photo(uuid, text, text, text) to authenticated;
grant execute on function public.gr_delete_job_photo(uuid) to authenticated;

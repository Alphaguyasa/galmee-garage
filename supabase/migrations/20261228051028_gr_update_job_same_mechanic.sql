-- gr_update_job_same_mechanic: a job keeps the mechanic it has when something else on it is saved, also after he left.
-- The function took only mechanics who work here now, so the reading or the work done of a job of somebody who left could
-- only be saved with another mechanic or none. A mechanic who left still cannot be put on a job that is not his.
-- Only this function changes; its rights stay as they are (create or replace).

create or replace function private.gr_update_job(p_job uuid, p_mechanic uuid, p_work_done text, p_odometer integer)
 returns void
 language plpgsql
 security definer
 set search_path to 'public', 'private'
as $function$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_job gr_job_cards%rowtype;
begin
  v_job := private.gr_lock_job(p_job, v_tenant);
  if v_job.status in ('delivered','cancelled') then raise exception 'job_closed'; end if;
  if p_mechanic is distinct from v_job.mechanic_id and p_mechanic is not null
     and not exists (select 1 from gr_mechanics where id = p_mechanic and tenant_id = v_tenant and active) then
    raise exception 'mechanic_not_found';
  end if;
  update gr_job_cards set mechanic_id = p_mechanic, work_done = nullif(btrim(p_work_done), ''), odometer_km = p_odometer where id = p_job;
end $function$;

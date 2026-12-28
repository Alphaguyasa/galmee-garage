-- gr_reverse_part_once: a part taken off a job goes back to the shelf once, also when two people press at the same moment.
-- The function read the part, waited for the job's lock and then judged by what it had read before waiting: the second
-- press put the parts back again (10 bought, 14 in stock). Now the part is read again after the lock.
-- Only this function changes; its rights stay as they are (create or replace).

CREATE OR REPLACE FUNCTION private.gr_reverse_part(p_part uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'private'
AS $function$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_part gr_job_parts%rowtype;
  v_job gr_job_cards%rowtype;
  m record;
begin
  select * into v_part from gr_job_parts where id = p_part and tenant_id = v_tenant;
  if not found then raise exception 'part_not_found'; end if;
  v_job := private.gr_lock_job(v_part.job_id, v_tenant);
  if v_job.status in ('delivered','cancelled') then raise exception 'job_closed'; end if;
  -- Read again after the lock: of two people pressing at once, the second finds it done.
  select * into v_part from gr_job_parts where id = p_part and tenant_id = v_tenant;
  if v_part.reversed_at is not null then raise exception 'already_reversed'; end if;

  for m in select batch_id, item_id, qty from stock_movements
           where tenant_id = v_tenant and ref_table = 'gr_job_parts' and ref_id = p_part and type = 'out' loop
    update stock_batches set qty = qty + m.qty where id = m.batch_id;
    insert into stock_movements(tenant_id, item_id, batch_id, type, qty, reason, ref_table, ref_id, user_id)
    values (v_tenant, m.item_id, m.batch_id, 'in', m.qty, 'job_reversal', 'gr_job_parts', p_part, auth.uid());
  end loop;

  update gr_job_parts set reversed_at = now(), reversed_by = auth.uid() where id = p_part;
  perform private.gr_recalc(v_part.job_id);
end $function$;

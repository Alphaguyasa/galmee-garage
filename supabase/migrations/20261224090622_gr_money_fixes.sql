-- gr_money_fixes: the two things about money a garage could not put right.
--
-- 1. Discount on a job. Every bill is bargained over; until now the only way was to take lines off and add them again
--    at a lower price, which spoiled the mechanics' pay sheet and the parts margin. The discount stands beside the
--    lines: total = parts + labour - discount. Owner and managers only, with a reason, only while the car is here and
--    never below what was already paid. Setting it again replaces it, 0 takes it away; who and when is kept.
-- 2. Taking back a payment recorded by mistake (wrong job, wrong amount, twice). As in the hotel app: the payment
--    stays and a second line with the same amount below zero takes it out, with a reason, once, owner and managers
--    only. What adds up gr_job_payments (daily report, owner summary) is right by itself; it counts on its own day.
--    After hand-over the customer owes that money again, so it goes back into the credit book.
--
-- Core tables are not changed. The core payments row stays (it cannot be below zero): screens that read core payments
-- must take the cancelled ones off.

alter table public.gr_job_cards
  add column discount numeric(12,2) not null default 0,
  add column discount_reason text check (char_length(btrim(discount_reason)) between 3 and 200),
  add column discount_by uuid,
  add column discount_at timestamptz,
  add constraint gr_job_cards_discount_fits check (discount >= 0 and discount <= parts_total + labour_total),
  add constraint gr_job_cards_discount_has_reason check (discount = 0 or discount_reason is not null);
alter table public.gr_job_cards alter column total set expression as (parts_total + labour_total - discount);
alter table public.gr_job_cards alter column balance set expression as (parts_total + labour_total - discount - paid_total);

-- Taking a line off can leave less than the discount: it shrinks with the bill, never past it.
create or replace function private.gr_recalc(p_job uuid) returns void
language sql set search_path = public, private as $$
  update gr_job_cards j set
    parts_total = s.parts, labour_total = s.labour, discount = least(j.discount, s.parts + s.labour)
  from (select
    coalesce((select sum(line_total) from gr_job_parts p where p.job_id = p_job and p.reversed_at is null), 0) as parts,
    coalesce((select sum(amount) from gr_job_labour l where l.job_id = p_job and l.reversed_at is null), 0) as labour) s
  where j.id = p_job;
$$;

create function private.gr_set_discount(p_job uuid, p_amount numeric, p_reason text)
returns void language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  v_job gr_job_cards%rowtype;
  v_amount numeric := round(p_amount, 2);
begin
  if private.current_app_role() not in ('owner', 'manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if v_amount is null or v_amount < 0 then raise exception 'bad_amount' using errcode = '22023'; end if;
  v_job := private.gr_lock_job(p_job, v_tenant);
  if v_job.status in ('delivered', 'cancelled') then raise exception 'job_closed'; end if;
  if v_amount = 0 then
    update gr_job_cards set discount = 0, discount_reason = null, discount_by = auth.uid(), discount_at = now() where id = p_job;
    return;
  end if;
  if coalesce(char_length(btrim(p_reason)), 0) not between 3 and 200 then raise exception 'reason_required' using errcode = '22023'; end if;
  if v_amount > v_job.parts_total + v_job.labour_total - v_job.paid_total then raise exception 'discount_too_big'; end if;
  update gr_job_cards set discount = v_amount, discount_reason = btrim(p_reason), discount_by = auth.uid(), discount_at = now() where id = p_job;
end $$;

alter table public.gr_job_payments
  add column reverses_id uuid unique references public.gr_job_payments(id),
  add column reason text check (char_length(btrim(reason)) between 3 and 200),
  drop constraint gr_job_payments_amount_check,
  add constraint gr_job_payments_amount_check check (case when reverses_id is null then amount > 0 and reason is null else amount < 0 and reason is not null end);

create function private.gr_reverse_payment(p_payment uuid, p_reason text)
returns uuid language plpgsql security definer set search_path = public, private as $$
declare
  v_tenant uuid := private.gr_require_tenant();
  p gr_job_payments%rowtype;
  v_job gr_job_cards%rowtype;
  v_id uuid;
begin
  if private.current_app_role() not in ('owner', 'manager') then raise exception 'not_allowed' using errcode = '42501'; end if;
  if coalesce(char_length(btrim(p_reason)), 0) not between 3 and 200 then raise exception 'reason_required' using errcode = '22023'; end if;
  select * into p from gr_job_payments where id = p_payment and tenant_id = v_tenant;
  if not found then raise exception 'payment_not_found' using errcode = 'P0002'; end if;
  if p.reverses_id is not null then raise exception 'bad_payment' using errcode = '22023'; end if;
  -- The job row is the lock: two people pressing at once queue here, and the second finds it done.
  v_job := private.gr_lock_job(p.job_id, v_tenant);
  if exists (select 1 from gr_job_payments where reverses_id = p.id) then raise exception 'already_reversed'; end if;
  insert into gr_job_payments (tenant_id, job_id, payment_id, amount, method, reverses_id, reason)
  values (v_tenant, p.job_id, p.payment_id, -p.amount, p.method, p.id, btrim(p_reason)) returning id into v_id;
  update gr_job_cards set paid_total = paid_total - p.amount where id = p.job_id;
  if v_job.status = 'delivered' then
    insert into credit_ledger (tenant_id, customer_id, type, amount, ref_table, ref_id, user_id)
    values (v_tenant, v_job.customer_id, 'debt', p.amount, 'gr_job_cards', p.job_id, auth.uid());
  end if;
  return v_id;
end $$;

-- What was let off and taken back, per day: discounts on the day the car was handed over (beside its parts and
-- labour in gr_daily_report), cancelled payments on the day they were cancelled.
create function public.gr_daily_corrections(p_from date, p_to date)
returns table (day date, discounts numeric, cancelled_count int, cancelled numeric)
language sql stable security invoker set search_path = public, private as $$
  with b as (select (p_from::timestamp at time zone 'Africa/Addis_Ababa') as t0,
                    ((least(p_to, p_from + 366) + 1)::timestamp at time zone 'Africa/Addis_Ababa') as t1),
  x as (
    select (j.delivered_at at time zone 'Africa/Addis_Ababa')::date as day, j.discount as d, 0 as n, 0::numeric as c
      from gr_job_cards j, b where j.status = 'delivered' and j.discount > 0 and j.delivered_at >= b.t0 and j.delivered_at < b.t1
    union all
    select (p.created_at at time zone 'Africa/Addis_Ababa')::date, 0, 1, -p.amount
      from gr_job_payments p, b where p.reverses_id is not null and p.created_at >= b.t0 and p.created_at < b.t1
  )
  select x.day, sum(x.d), sum(x.n)::int, sum(x.c) from x group by x.day order by x.day
$$;

create function public.gr_set_discount(p_job uuid, p_amount numeric, p_reason text default null)
returns void language sql security invoker set search_path = public, private as $$ select private.gr_set_discount(p_job, p_amount, p_reason) $$;
create function public.gr_reverse_payment(p_payment uuid, p_reason text)
returns uuid language sql security invoker set search_path = public, private as $$ select private.gr_reverse_payment(p_payment, p_reason) $$;
revoke all on function private.gr_set_discount(uuid, numeric, text) from public, anon;
revoke all on function private.gr_reverse_payment(uuid, text) from public, anon;
revoke all on function public.gr_set_discount(uuid, numeric, text) from public, anon;
revoke all on function public.gr_reverse_payment(uuid, text) from public, anon;
revoke all on function public.gr_daily_corrections(date, date) from public, anon;
grant execute on function private.gr_set_discount(uuid, numeric, text) to authenticated;
grant execute on function private.gr_reverse_payment(uuid, text) to authenticated;
grant execute on function public.gr_set_discount(uuid, numeric, text) to authenticated;
grant execute on function public.gr_reverse_payment(uuid, text) to authenticated;
grant execute on function public.gr_daily_corrections(date, date) to authenticated;

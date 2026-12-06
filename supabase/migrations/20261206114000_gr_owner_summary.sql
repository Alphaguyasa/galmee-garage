-- gr_owner_summary: the garage's row of the owner-summary contract (E3 step 11), read by the Telegram bot's /today
-- and /owed. One row per garage tenant the caller can see (security_invoker), for today in Africa/Addis_Ababa.
--   tx_count / sales_total = jobs delivered today and their bill totals
--   cash_total             = job payments taken in cash today
--   credit_total           = what is still unpaid on the jobs delivered today (posted as customer debt)
--   owed_total             = all customer debt (customer_balances), same as the credit screen
--   attention_count        = jobs ready and waiting for the customer to collect
--   extra                  = telebirr_total, other_total, collected_total, open_jobs, ready_jobs, service_due_7d
-- Figures only: no customer names or plates cross this view.
create or replace view public.gr_owner_summary with (security_invoker = true) as
with bounds as (
  select x.d as day,
         (x.d::timestamp at time zone 'Africa/Addis_Ababa') as t0,
         ((x.d + 1)::timestamp at time zone 'Africa/Addis_Ababa') as t1
    from (select (now() at time zone 'Africa/Addis_Ababa')::date as d) x
)
select t.id as tenant_id,
       b.day,
       coalesce(d.n, 0)::integer as tx_count,
       coalesce(d.total, 0)::numeric(14,2) as sales_total,
       coalesce(p.cash, 0)::numeric(14,2) as cash_total,
       coalesce(d.unpaid, 0)::numeric(14,2) as credit_total,
       coalesce(o.owed, 0)::numeric(14,2) as owed_total,
       coalesce(j.ready, 0)::integer as attention_count,
       jsonb_build_object(
         'telebirr_total', coalesce(p.telebirr, 0)::numeric(14,2),
         'other_total', coalesce(p.other, 0)::numeric(14,2),
         'collected_total', coalesce(p.total, 0)::numeric(14,2),
         'open_jobs', coalesce(j.open, 0),
         'ready_jobs', coalesce(j.ready, 0),
         'service_due_7d', coalesce(sd.n, 0)
       ) as extra
  from public.tenants t
 cross join bounds b
  left join lateral (
    select count(*) as n, sum(jc.total) as total, sum(greatest(jc.balance, 0)) as unpaid
      from public.gr_job_cards jc
     where jc.tenant_id = t.id and jc.status = 'delivered' and jc.delivered_at >= b.t0 and jc.delivered_at < b.t1
  ) d on true
  left join lateral (
    select sum(jp.amount) as total,
           sum(jp.amount) filter (where jp.method = 'cash') as cash,
           sum(jp.amount) filter (where jp.method = 'telebirr') as telebirr,
           sum(jp.amount) filter (where jp.method not in ('cash', 'telebirr')) as other
      from public.gr_job_payments jp
     where jp.tenant_id = t.id and jp.created_at >= b.t0 and jp.created_at < b.t1
  ) p on true
  left join lateral (
    select count(*) filter (where jc.status not in ('delivered', 'cancelled')) as open,
           count(*) filter (where jc.status = 'ready') as ready
      from public.gr_job_cards jc
     where jc.tenant_id = t.id and jc.status not in ('delivered', 'cancelled')
  ) j on true
  left join lateral (
    select sum(cb.balance) filter (where cb.balance > 0) as owed
      from public.customer_balances cb
     where cb.tenant_id = t.id
  ) o on true
  left join lateral (
    select count(*) as n
      from public.gr_service_due sdv
     where sdv.tenant_id = t.id and sdv.next_date is not null and sdv.next_date <= b.day + 7
  ) sd on true
 where t.vertical = 'garage';

revoke all on public.gr_owner_summary from public, anon, authenticated;
grant select on public.gr_owner_summary to authenticated, service_role;

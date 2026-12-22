-- Courtesy status link: a cancelled job is closed, so its link stops showing at once
-- (same as an unknown token: the page answers "not found"). Delivered jobs keep the
-- 14-day window so the customer can still see the amount due after hand-over.
drop policy gr_job_cards_public on public.gr_job_cards;
create policy gr_job_cards_public on public.gr_job_cards for select to anon
  using (
    id in (select l.job_id from public.gr_status_links l)
    and status <> 'cancelled'
    and (delivered_at is null or delivered_at > now() - interval '14 days')
  );

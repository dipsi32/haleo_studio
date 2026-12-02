-- The realtor plan's Stripe lookup key is haleo_realtor_sub_monthly_99
-- (docs/billing.md). has_realtor_plan() matched 'realtor%', which that key
-- doesn't start with, so a paying realtor would have had no access. Match
-- "realtor" anywhere in the key. (20261202120000_billing.sql is already
-- applied in production, so this is its own migration.)
create or replace function public.has_realtor_plan()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from subscriptions
     where user_id = auth.uid() and status in ('active', 'trialing') and price_lookup_key like '%realtor%'
  );
$$;
grant execute on function public.has_realtor_plan() to authenticated;

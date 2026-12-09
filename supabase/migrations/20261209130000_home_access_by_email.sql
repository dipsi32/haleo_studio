-- A home's history follows the email it was paid with, not only the session
-- that paid. A guest who pays $49 on /find (an anonymous session) can then
-- sign in anywhere with that email, open the emailed link, and it's theirs.
-- Only a confirmed email counts, read from auth.users, never from the token.
create or replace function public.has_home_access(p_address_key text)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    public.has_role(auth.uid(), 'admin'::app_role)
    or exists (select 1 from home_unlocks where user_id = auth.uid() and address_key = p_address_key)
    or exists (
      select 1
      from home_unlocks hu
      join auth.users u on u.id = auth.uid()
      where hu.address_key = p_address_key
        and hu.source in ('stripe', 'coupon')
        and hu.email is not null
        and u.email is not null
        and u.email_confirmed_at is not null
        and lower(hu.email) = lower(u.email)
    )
    or public.has_realtor_plan()
  );
$$;
grant execute on function public.has_home_access(text) to authenticated;

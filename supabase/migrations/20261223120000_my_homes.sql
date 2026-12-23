-- Every home a person has paid to look up stays theirs, as a keepsake in their
-- account (/account, "Your homes"). Their own unlocks, plus the ones paid with
-- their confirmed email as a guest (the same rule as has_home_access). One row
-- per home, the first time it became theirs.
create or replace function public.my_homes()
returns table (address_key text, street text, zip text, unlocked_at timestamptz)
language sql stable security definer set search_path = public as $$
  select distinct on (hu.address_key) hu.address_key, hu.street, hu.zip, hu.created_at
  from home_unlocks hu
  left join auth.users u on u.id = auth.uid()
  where auth.uid() is not null
    and hu.street is not null
    and hu.zip is not null
    and (
      hu.user_id = auth.uid()
      or (
        hu.source in ('stripe', 'coupon')
        and hu.email is not null
        and u.email is not null
        and u.email_confirmed_at is not null
        and lower(hu.email) = lower(u.email)
      )
    )
  order by hu.address_key, hu.created_at asc;
$$;
revoke all on function public.my_homes() from public, anon;
grant execute on function public.my_homes() to authenticated;

-- Realtor gifts (docs/realtor-gifts.md). A realtor signs up at /realtor, gets three
-- free credits, and spends one to give a client their home's history (/gift/:token)
-- or to open a home themselves. The client signs in to claim it, and the home is
-- theirs for good, in "Your homes" on /account.
--
-- Every write goes through a security-definer function below: nobody can give
-- themselves credits, claim someone else's gift or unlock a home directly.

-- Gifts and credits unlock homes too.
alter table public.home_unlocks drop constraint if exists home_unlocks_source_check;
alter table public.home_unlocks add constraint home_unlocks_source_check
  check (source in ('stripe', 'coupon', 'admin', 'code', 'gift', 'credit'));

create table if not exists public.realtor_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  brokerage text check (brokerage is null or length(brokerage) <= 120),
  phone text check (phone is null or length(phone) <= 40),
  -- What they tell us. Haleo doesn't check it, and never shows it as checked.
  dre_license text check (dre_license is null or length(dre_license) <= 20),
  credits_left integer not null default 3 check (credits_left >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.realtor_profiles enable row level security;
drop policy if exists "Realtors read own profile" on public.realtor_profiles;
create policy "Realtors read own profile" on public.realtor_profiles for select to authenticated using (user_id = auth.uid());
drop policy if exists "Admins read realtor profiles" on public.realtor_profiles;
create policy "Admins read realtor profiles" on public.realtor_profiles for select to authenticated using (public.has_role(auth.uid(), 'admin'::app_role));

create table if not exists public.home_gifts (
  -- 128 random bits: the link is the key, like a brief link.
  token text primary key default replace(gen_random_uuid()::text, '-', ''),
  realtor_user_id uuid not null references auth.users(id) on delete cascade,
  street text not null,
  zip text not null check (zip ~ '^[0-9]{5}$'),
  -- supabase/functions/_shared/billing.ts homeKey()
  address_key text not null,
  client_name text not null check (length(trim(client_name)) between 1 and 80),
  client_email text check (client_email is null or length(client_email) <= 200),
  note text check (note is null or length(note) <= 600),
  -- true when the realtor's plan paid for it, not a credit.
  on_plan boolean not null default false,
  created_at timestamptz not null default now(),
  opened_at timestamptz,
  claimed_by uuid references auth.users(id) on delete set null,
  claimed_at timestamptz
);
create index if not exists home_gifts_realtor on public.home_gifts (realtor_user_id, created_at desc);
alter table public.home_gifts enable row level security;
drop policy if exists "Realtors read own gifts" on public.home_gifts;
create policy "Realtors read own gifts" on public.home_gifts for select to authenticated using (realtor_user_id = auth.uid());
drop policy if exists "Admins read gifts" on public.home_gifts;
create policy "Admins read gifts" on public.home_gifts for select to authenticated using (public.has_role(auth.uid(), 'admin'::app_role));

-- A real account, not an anonymous session.
create or replace function public.is_member()
returns boolean language sql stable set search_path = public as $$
  select auth.uid() is not null and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false;
$$;

-- Sign up, or update their details. Credits are set once, here, on the first save.
create or replace function public.save_realtor_profile(p_name text, p_brokerage text, p_phone text, p_dre text)
returns public.realtor_profiles
language plpgsql security definer set search_path = public as $$
declare r public.realtor_profiles;
begin
  if not public.is_member() then raise exception 'sign_in_required'; end if;
  insert into realtor_profiles (user_id, name, brokerage, phone, dre_license)
  values (auth.uid(), trim(p_name), nullif(trim(p_brokerage), ''), nullif(trim(p_phone), ''), nullif(upper(trim(p_dre)), ''))
  on conflict (user_id) do update
    set name = excluded.name, brokerage = excluded.brokerage, phone = excluded.phone,
        dre_license = excluded.dre_license, updated_at = now()
  returning * into r;
  return r;
end $$;

-- One credit, or the plan. Raises when there's neither. Returns true if on the plan.
create or replace function public.spend_realtor_credit()
returns boolean
language plpgsql security definer set search_path = public as $$
declare left_now integer;
begin
  if public.has_realtor_plan() then return true; end if;
  update realtor_profiles set credits_left = credits_left - 1, updated_at = now()
   where user_id = auth.uid() and credits_left > 0
   returning credits_left into left_now;
  if left_now is null then raise exception 'no_credits'; end if;
  return false;
end $$;
revoke all on function public.spend_realtor_credit() from public, anon, authenticated;

-- Give a client their home's history. Returns the gift's token.
create or replace function public.gift_home(
  p_street text, p_zip text, p_address_key text, p_client_name text, p_client_email text, p_note text
) returns text
language plpgsql security definer set search_path = public as $$
declare t text; plan boolean;
begin
  if not public.is_member() then raise exception 'sign_in_required'; end if;
  if not exists (select 1 from realtor_profiles where user_id = auth.uid()) then raise exception 'realtor_profile_required'; end if;
  if coalesce(trim(p_street), '') = '' or p_zip !~ '^[0-9]{5}$' or coalesce(p_address_key, '') = '' then raise exception 'address_required'; end if;
  if coalesce(trim(p_client_name), '') = '' then raise exception 'client_name_required'; end if;
  plan := public.spend_realtor_credit();
  insert into home_gifts (realtor_user_id, street, zip, address_key, client_name, client_email, note, on_plan)
  values (auth.uid(), trim(p_street), p_zip, p_address_key, trim(p_client_name),
          nullif(lower(trim(p_client_email)), ''), nullif(trim(p_note), ''), plan)
  returning token into t;
  return t;
end $$;

-- Open a home themselves. Free if they already have it; otherwise one credit (or the plan).
create or replace function public.realtor_open_home(p_street text, p_zip text, p_address_key text)
returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then raise exception 'sign_in_required'; end if;
  if not exists (select 1 from realtor_profiles where user_id = auth.uid()) then raise exception 'realtor_profile_required'; end if;
  if public.has_home_access(p_address_key) then return true; end if;
  perform public.spend_realtor_credit();
  insert into home_unlocks (user_id, address_key, street, zip, source, amount)
  values (auth.uid(), p_address_key, trim(p_street), p_zip, 'credit', 0)
  on conflict (user_id, address_key) do nothing;
  return true;
end $$;

-- What the gift page shows. Public: the token is the key. The first view by anyone
-- but the realtor marks it opened, so the realtor sees "Opened".
create or replace function public.gift_preview(p_token text)
returns table (
  realtor_name text, brokerage text, client_name text, note text, street text, zip text,
  created_at timestamptz, claimed boolean, claimed_by_you boolean, from_you boolean
)
language plpgsql security definer set search_path = public as $$
begin
  update home_gifts g set opened_at = now()
   where g.token = p_token and g.opened_at is null and g.realtor_user_id is distinct from auth.uid();
  return query
    select p.name, p.brokerage, split_part(g.client_name, ' ', 1), g.note, g.street, g.zip, g.created_at,
           g.claimed_by is not null, g.claimed_by is not distinct from auth.uid() and auth.uid() is not null,
           g.realtor_user_id = auth.uid()
      from home_gifts g join realtor_profiles p on p.user_id = g.realtor_user_id
     where g.token = p_token;
end $$;

-- The client claims it: the home is theirs. One person per gift; claiming again is fine.
create or replace function public.claim_gift(p_token text)
returns table (street text, zip text)
language plpgsql security definer set search_path = public as $$
declare g public.home_gifts; email text;
begin
  if not public.is_member() then raise exception 'sign_in_required'; end if;
  select * into g from home_gifts where token = p_token for update;
  if not found then raise exception 'gift_not_found'; end if;
  if g.claimed_by is not null and g.claimed_by <> auth.uid() then raise exception 'already_claimed'; end if;
  select u.email into email from auth.users u where u.id = auth.uid();
  insert into home_unlocks (user_id, address_key, street, zip, email, source, amount)
  values (auth.uid(), g.address_key, g.street, g.zip, email, 'gift', 0)
  on conflict (user_id, address_key) do nothing;
  if g.claimed_by is null then
    update home_gifts set claimed_by = auth.uid(), claimed_at = now(), opened_at = coalesce(opened_at, now()) where token = p_token;
  end if;
  return query select g.street, g.zip;
end $$;

revoke all on function public.save_realtor_profile(text, text, text, text) from public, anon;
revoke all on function public.gift_home(text, text, text, text, text, text) from public, anon;
revoke all on function public.realtor_open_home(text, text, text) from public, anon;
revoke all on function public.claim_gift(text) from public, anon;
grant execute on function public.save_realtor_profile(text, text, text, text) to authenticated;
grant execute on function public.gift_home(text, text, text, text, text, text) to authenticated;
grant execute on function public.realtor_open_home(text, text, text) to authenticated;
grant execute on function public.claim_gift(text) to authenticated;
grant execute on function public.gift_preview(text) to anon, authenticated;
grant execute on function public.is_member() to authenticated;

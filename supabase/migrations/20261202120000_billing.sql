-- Billing (docs/billing.md). What people bought and what it unlocks.
-- Only the server writes grants: the stripe-webhook and billing-checkout edge
-- functions, with the service role. The app can read its own rows and ask
-- has_home_access(); it can never mark anything paid.

-- ── Homeowners: a home's Full Home Report ─────────────────────────────────
create table if not exists public.home_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- supabase/functions/_shared/billing.ts homeKey(): "5343 lenora ave|95124"
  address_key text not null,
  street text,
  zip text,
  email text,
  -- stripe: paid · coupon: a 100%-off promo code in Checkout · admin · code: a pilot access code
  source text not null check (source in ('stripe', 'coupon', 'admin', 'code')),
  amount integer not null default 0,
  stripe_session_id text unique,
  access_code text,
  created_at timestamptz not null default now(),
  unique (user_id, address_key)
);
alter table public.home_unlocks enable row level security;
drop policy if exists "Read own home unlocks" on public.home_unlocks;
create policy "Read own home unlocks" on public.home_unlocks for select to authenticated using (user_id = auth.uid());
drop policy if exists "Admins read home unlocks" on public.home_unlocks;
create policy "Admins read home unlocks" on public.home_unlocks for select to authenticated using (public.has_role(auth.uid(), 'admin'::app_role));

-- ── Realtors: the monthly plan ────────────────────────────────────────────
create table if not exists public.billing_customers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text not null unique,
  created_at timestamptz not null default now()
);
alter table public.billing_customers enable row level security;
drop policy if exists "Read own billing customer" on public.billing_customers;
create policy "Read own billing customer" on public.billing_customers for select to authenticated using (user_id = auth.uid());

create table if not exists public.subscriptions (
  stripe_subscription_id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  stripe_customer_id text,
  status text not null,
  price_lookup_key text,
  cancel_at_period_end boolean not null default false,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subscriptions_user_idx on public.subscriptions(user_id);
alter table public.subscriptions enable row level security;
drop policy if exists "Read own subscriptions" on public.subscriptions;
create policy "Read own subscriptions" on public.subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists "Admins read subscriptions" on public.subscriptions;
create policy "Admins read subscriptions" on public.subscriptions for select to authenticated using (public.has_role(auth.uid(), 'admin'::app_role));

-- ── Every Stripe event, once (the webhook skips repeats) ──────────────────
create table if not exists public.stripe_events (
  id text primary key,
  type text not null,
  outcome text,
  received_at timestamptz not null default now()
);
alter table public.stripe_events enable row level security;
-- No policies: server only.

-- ── Pilot access codes: free unlocks without Stripe ───────────────────────
-- Create one (SQL editor):  insert into access_codes (code, kinds, uses_left, note)
--                           values ('PILOT-LENORA', '{home}', 5, 'Neighbors of the first pilot');
create table if not exists public.access_codes (
  code text primary key,
  kinds text[] not null default '{home}',
  uses_left integer not null default 1 check (uses_left >= 0),
  expires_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);
alter table public.access_codes enable row level security;
drop policy if exists "Admins manage access codes" on public.access_codes;
create policy "Admins manage access codes" on public.access_codes for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::app_role)) with check (public.has_role(auth.uid(), 'admin'::app_role));

-- Atomically spend one use of a code for a kind. True if it was valid.
create or replace function public.redeem_access_code(p_code text, p_kind text)
returns boolean language plpgsql security definer set search_path = public as $$
declare left_after integer;
begin
  update access_codes
     set uses_left = uses_left - 1
   where upper(code) = upper(trim(p_code))
     and p_kind = any(kinds)
     and uses_left > 0
     and (expires_at is null or expires_at > now())
  returning uses_left into left_after;
  return found;
end $$;
revoke all on function public.redeem_access_code(text, text) from public, anon, authenticated;
grant execute on function public.redeem_access_code(text, text) to service_role;

-- ── Access checks the app calls ───────────────────────────────────────────
create or replace function public.has_realtor_plan()
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and exists (
    select 1 from subscriptions
     where user_id = auth.uid() and status in ('active', 'trialing') and price_lookup_key like '%realtor%'
  );
$$;

create or replace function public.has_home_access(p_address_key text)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    public.has_role(auth.uid(), 'admin'::app_role)
    or exists (select 1 from home_unlocks where user_id = auth.uid() and address_key = p_address_key)
    or public.has_realtor_plan()
  );
$$;
grant execute on function public.has_realtor_plan() to authenticated;
grant execute on function public.has_home_access(text) to authenticated;

-- ── Contractors: a lead is paid for and unlocked by the server only ───────
alter table public.contractor_payments add column if not exists stripe_session_id text unique;
-- The browser used to write its own "paid" row (simulated test mode). No more.
drop policy if exists "Contractors insert own payments" on public.contractor_payments;

-- Only the server (service role), an admin, or the database owner may unlock
-- a send. Anyone else's change to unlocked_at is ignored; their other edits
-- (passing on a lead, replying) still go through.
create or replace function public.guard_send_unlock()
returns trigger language plpgsql security invoker set search_path = public as $$
begin
  -- Runs as the caller (security invoker), so current_user is who's asking:
  -- service_role (edge functions), postgres/supabase_admin (the SQL editor,
  -- migrations), or authenticated/anon (the app), who may not unlock.
  if new.unlocked_at is distinct from old.unlocked_at
     and current_user not in ('service_role', 'postgres', 'supabase_admin')
     and not coalesce(public.has_role(auth.uid(), 'admin'::app_role), false) then
    new.unlocked_at := old.unlocked_at;
  end if;
  return new;
end $$;
drop trigger if exists guard_send_unlock on public.outreach_sends;
create trigger guard_send_unlock before update on public.outreach_sends
  for each row execute function public.guard_send_unlock();

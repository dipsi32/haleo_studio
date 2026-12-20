-- A permit check (/permit-check, docs/permit-check.md): one permit, bought by
-- one account. Written only by the server: stripe-webhook once Stripe says it's
-- paid, or billing-checkout for an admin. Read by the permit-check function.
create table if not exists public.permit_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- The city's permit number, "2026-123456-RS".
  permit_number text not null,
  folder_rsn text,
  email text,
  -- stripe: paid · coupon: a 100%-off promo code in Checkout · admin
  source text not null check (source in ('stripe', 'coupon', 'admin')),
  amount integer not null default 0,
  stripe_session_id text unique,
  created_at timestamptz not null default now(),
  unique (user_id, permit_number)
);
alter table public.permit_checks enable row level security;
drop policy if exists "Read own permit checks" on public.permit_checks;
create policy "Read own permit checks" on public.permit_checks for select to authenticated using (user_id = auth.uid());
drop policy if exists "Admins read permit checks" on public.permit_checks;
create policy "Admins read permit checks" on public.permit_checks for select to authenticated using (public.has_role(auth.uid(), 'admin'::app_role));

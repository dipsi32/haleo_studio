-- Around the Block by email (docs/around-the-block.md): a neighbor asks for
-- their street's news, confirms from the first email, and gets a morning note
-- only when something's new. Written and read only by edge functions with the
-- service role: RLS on, no policies, so no browser can read anyone's email.

create table if not exists public.block_subscriptions (
  id uuid primary key default gen_random_uuid(),
  -- One secret per subscription: the confirm and stop links in every email.
  token uuid not null unique default gen_random_uuid(),
  email text not null check (length(email) between 5 and 200),
  user_id uuid references auth.users (id) on delete set null,
  street text check (street is null or length(street) <= 120),
  zip text not null check (zip ~ '^95[01][0-9]{2}$'),
  -- Where they signed up: ask (first visit), feed, share (a friend's link).
  source text not null default 'feed' check (source ~ '^[a-z_]{2,20}$'),
  -- Members are confirmed at once; guests confirm from the first email.
  confirmed_at timestamptz,
  -- What we've already told them (keys from _shared/blockDigest.ts).
  seen text[] not null default '{}',
  last_sent_at timestamptz,
  emails_sent int not null default 0,
  stopped_at timestamptz,
  created_at timestamptz not null default now()
);

-- One live subscription per person per ZIP (a new street replaces the old one).
create unique index if not exists block_subscriptions_live on public.block_subscriptions (lower(email), zip) where stopped_at is null;
create index if not exists block_subscriptions_due on public.block_subscriptions (zip) where stopped_at is null and confirmed_at is not null;

alter table public.block_subscriptions enable row level security;

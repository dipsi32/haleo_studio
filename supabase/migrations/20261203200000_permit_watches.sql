-- "Keep me posted" on a permit (/house), and the /find timeline line's cache.
-- Both are written and read only by edge functions with the service role:
-- RLS is on with no policies, so the browser can't read anyone's email.

create table if not exists public.permit_watches (
  id uuid primary key default gen_random_uuid(),
  -- One secret per watch: the confirm and stop links in every email.
  token uuid not null unique default gen_random_uuid(),
  email text not null,
  user_id uuid references auth.users (id) on delete set null,
  permit_number text not null,
  folder_rsn text not null,
  what text not null,
  street text not null,
  zip text not null,
  -- The city's record as we last read it (status, dates, every step).
  snapshot jsonb not null,
  -- Members are confirmed at once; guests confirm from the first email.
  confirmed_at timestamptz,
  expiry_warned boolean not null default false,
  last_checked_at timestamptz,
  last_change_at timestamptz,
  emails_sent int not null default 0,
  stopped_at timestamptz,
  stop_reason text check (stop_reason in ('finaled', 'expired', 'unsubscribed', 'not_found')),
  created_at timestamptz not null default now()
);

-- One live watch per person per permit.
create unique index if not exists permit_watches_live on public.permit_watches (lower(email), permit_number) where stopped_at is null;
create index if not exists permit_watches_due on public.permit_watches (last_checked_at) where stopped_at is null and confirmed_at is not null;

alter table public.permit_watches enable row level security;

-- How long permits of a kind took to be approved in a ZIP: the city's dates,
-- read from its portal once and kept for two weeks.
create table if not exists public.permit_timelines (
  zip text not null,
  job text not null,
  days int[] not null,
  since date,
  computed_at timestamptz not null default now(),
  primary key (zip, job)
);

alter table public.permit_timelines enable row level security;

-- Everything an owner does on a home's history, kept with their account
-- (docs/home-desk.md): the job list, who they asked, the notes they copied or
-- texted, the download, and why they're here. So /account and the history page
-- can show where they left off, on any device.
--
-- Only their own actions. The city's record is never copied here.
create table if not exists public.home_desk (
  user_id uuid not null references auth.users(id) on delete cascade,
  -- supabase/functions/_shared/billing.ts homeKey(): "5343 lenora ave|95124"
  address_key text not null,
  street text not null,
  zip text not null,
  -- The job list (src/lib/jobList.ts JobItem[]), and whether it has been started.
  jobs jsonb not null default '[]'::jsonb,
  jobs_seeded boolean not null default false,
  -- Why they're here (src/lib/homeTriage.ts Intent), once they've said.
  intent text,
  -- What they did, oldest first, at most 200 (src/lib/homeDesk.ts DeskEntry).
  log jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, address_key),
  constraint home_desk_jobs_array check (jsonb_typeof(jobs) = 'array' and jsonb_array_length(jobs) <= 100),
  constraint home_desk_log_array check (jsonb_typeof(log) = 'array' and jsonb_array_length(log) <= 200),
  constraint home_desk_intent_len check (intent is null or length(intent) <= 40)
);
alter table public.home_desk enable row level security;

-- Their own rows, only for a home they have the history of.
drop policy if exists "home_desk own read" on public.home_desk;
create policy "home_desk own read" on public.home_desk for select to authenticated
  using (user_id = auth.uid());
drop policy if exists "home_desk own insert" on public.home_desk;
create policy "home_desk own insert" on public.home_desk for insert to authenticated
  with check (user_id = auth.uid() and public.has_home_access(address_key));
drop policy if exists "home_desk own update" on public.home_desk;
create policy "home_desk own update" on public.home_desk for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.has_home_access(address_key));
grant select, insert, update on public.home_desk to authenticated;

-- /account: each home's desk, with the weekly check's state and their last visit (home_watch has no policies).
create or replace function public.my_home_desks()
returns table (address_key text, jobs jsonb, intent text, log jsonb, updated_at timestamptz, notify boolean, seen_at timestamptz)
language sql stable security definer set search_path = public as $$
  select coalesce(d.address_key, w.address_key), coalesce(d.jobs, '[]'::jsonb), d.intent, coalesce(d.log, '[]'::jsonb),
         d.updated_at, w.notify, w.seen_at
  from (select * from public.home_desk where user_id = auth.uid()) d
  full join (select * from public.home_watch where user_id = auth.uid()) w on w.address_key = d.address_key;
$$;
revoke all on function public.my_home_desks() from public, anon;
grant execute on function public.my_home_desks() to authenticated;

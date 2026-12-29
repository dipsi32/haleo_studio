-- Keeping a bought home history current (docs/home-history-updates.md).
--
-- The history itself is always read fresh from the city. This keeps only a few
-- facts per permit (number, plain name, the city's status words, sign-off date,
-- document count) from the owner's last visit, so the page can say what changed
-- since then, and a weekly check (send-home-changes) can email them when the
-- city's file changes. Nothing here is a copy of the record.
create table if not exists public.home_watch (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- supabase/functions/_shared/billing.ts homeKey(): "5343 lenora ave|95124"
  address_key text not null,
  street text not null,
  zip text not null,
  email text,
  -- [{ permit, what, status, finaled, docs }] as of seen_at (_shared/homeChanges.ts SnapPermit)
  permits jsonb not null default '[]'::jsonb,
  seen_at timestamptz not null default now(),
  -- The weekly check: when it last read the city's file, and what it already emailed about since their last visit.
  checked_at timestamptz,
  mailed text[] not null default '{}',
  last_mailed_at timestamptz,
  emails_sent integer not null default 0,
  notify boolean not null default true,
  stop_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now(),
  unique (user_id, address_key)
);
alter table public.home_watch enable row level security;
-- No policies: owners reach their row only through the functions below; the weekly check uses the service role.
create index if not exists home_watch_due on public.home_watch (checked_at nulls first) where notify;

-- The owner opened the history: hand back what they saw last time, and remember what they see now.
create or replace function public.record_home_seen(p_address_key text, p_street text, p_zip text, p_permits jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  prev public.home_watch;
  addr text;
begin
  if auth.uid() is null or not public.has_home_access(p_address_key) then
    return null;
  end if;
  if jsonb_typeof(p_permits) <> 'array' or jsonb_array_length(p_permits) > 500 then
    raise exception 'bad permits';
  end if;
  select email into addr from auth.users where id = auth.uid();
  select * into prev from public.home_watch where user_id = auth.uid() and address_key = p_address_key;
  -- Admins open any home to look into it: they don't get the weekly email unless they turn it on.
  insert into public.home_watch (user_id, address_key, street, zip, email, permits, seen_at, mailed, notify)
  values (auth.uid(), p_address_key, left(p_street, 200), left(p_zip, 10), addr, p_permits, now(), '{}',
          not coalesce(public.has_role(auth.uid(), 'admin'::app_role), false))
  on conflict (user_id, address_key) do update
    set permits = excluded.permits, seen_at = now(), mailed = '{}', street = excluded.street, zip = excluded.zip,
        email = coalesce(excluded.email, public.home_watch.email);
  if prev.id is null then
    return jsonb_build_object('first', true, 'notify', not coalesce(public.has_role(auth.uid(), 'admin'::app_role), false), 'email', addr is not null);
  end if;
  return jsonb_build_object('first', false, 'seen_at', prev.seen_at, 'permits', prev.permits, 'notify', prev.notify, 'email', coalesce(addr, prev.email) is not null);
end $$;
revoke all on function public.record_home_seen(text, text, text, jsonb) from public, anon;
grant execute on function public.record_home_seen(text, text, text, jsonb) to authenticated;

-- The owner's switch on the page.
create or replace function public.set_home_updates(p_address_key text, p_on boolean)
returns boolean language sql security definer set search_path = public as $$
  update public.home_watch set notify = p_on where user_id = auth.uid() and address_key = p_address_key returning notify;
$$;
revoke all on function public.set_home_updates(text, boolean) from public, anon;
grant execute on function public.set_home_updates(text, boolean) to authenticated;

-- "Stop these emails", from the email itself: no sign-in needed, the token is the key. Hands back the street to say which.
create or replace function public.stop_home_updates(p_token uuid)
returns text language sql security definer set search_path = public as $$
  update public.home_watch set notify = false where stop_token = p_token returning street;
$$;
revoke all on function public.stop_home_updates(uuid) from public;
grant execute on function public.stop_home_updates(uuid) to anon, authenticated;

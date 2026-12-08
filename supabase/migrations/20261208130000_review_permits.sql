-- Permits still in plan review, findable by address (docs/permit-watch.md).
-- The open-data feeds list a permit only once it's issued; index-review-permits
-- keeps this from the city's own permit search instead. Public records, but
-- read only through review_permits_at: one address at a time, never the table.

create table if not exists public.sj_review_permits (
  permit_number text primary key,
  prefix text not null,
  folder_rsn text not null,
  house_number text not null,
  street_key text not null,
  street text not null,
  zip5 text,
  what text,
  status text not null,
  filed date,
  seen_at timestamptz not null default now()
);
create index if not exists sj_review_permits_address on public.sj_review_permits (house_number, street_key);
create index if not exists sj_review_permits_prefix on public.sj_review_permits (prefix);
alter table public.sj_review_permits enable row level security;

-- Which blocks of permit numbers we've read, and when. "2026-148" (a thousand
-- numbers) only says whether the block has anything; "2026-1483" (a hundred)
-- is what we actually read.
create table if not exists public.sj_permit_prefixes (
  prefix text primary key,
  year int not null,
  rows int,
  in_review int not null default 0,
  newest date,
  checked_at timestamptz
);
create index if not exists sj_permit_prefixes_due on public.sj_permit_prefixes (checked_at nulls first);
alter table public.sj_permit_prefixes enable row level security;

create or replace function public.review_permits_at(p_house text, p_key text, p_zip text)
returns table (permit_number text, what text, status text, filed date, street text)
language sql stable security definer set search_path = public as $$
  select r.permit_number, r.what, r.status, r.filed, r.street
    from sj_review_permits r
   where r.house_number = p_house
     and r.street_key = p_key
     and (r.zip5 is null or p_zip is null or r.zip5 = p_zip)
   order by r.filed desc nulls last
   limit 5;
$$;
grant execute on function public.review_permits_at(text, text, text) to anon, authenticated;

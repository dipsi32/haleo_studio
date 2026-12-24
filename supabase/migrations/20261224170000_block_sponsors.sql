-- Around the Block's one local-business spot per ZIP (docs/around-the-block.md).
-- Always labelled "Sponsored" on the page. Added by us (SQL or the dashboard)
-- once a business has paid; anyone can read the live ones.

create table if not exists public.block_sponsors (
  id uuid primary key default gen_random_uuid(),
  zip text not null check (zip ~ '^95[01][0-9]{2}$'),
  name text not null check (length(name) between 2 and 60),
  -- One line in their words, e.g. "Family bakery on Camden since 1994."
  line text not null check (length(line) between 4 and 140),
  url text not null check (url ~ '^https://'),
  starts_on date not null default current_date,
  ends_on date not null,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create index if not exists block_sponsors_zip on public.block_sponsors (zip, ends_on);

alter table public.block_sponsors enable row level security;

drop policy if exists "Live sponsors are public" on public.block_sponsors;
create policy "Live sponsors are public" on public.block_sponsors
  for select to anon, authenticated
  using (current_date between starts_on and ends_on);

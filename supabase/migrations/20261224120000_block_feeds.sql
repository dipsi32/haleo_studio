-- Around the Block (docs/around-the-block.md): one saved read of the city's open
-- permit feeds per ZIP, refreshed every six hours by the block-feed function.
-- Public records only, already stripped of people: anyone may read it.
create table if not exists public.block_feeds (
  zip text primary key check (zip ~ '^95[01][0-9]{2}$'),
  items jsonb not null default '[]'::jsonb,
  fetched_at timestamptz not null default now()
);
alter table public.block_feeds enable row level security;
drop policy if exists "Anyone reads block feeds" on public.block_feeds;
create policy "Anyone reads block feeds" on public.block_feeds for select to anon, authenticated using (true);

-- Around the Block's news (docs/around-the-block.md): what's proposed nearby and the
-- biggest jobs, saved with each ZIP's feed. Null means "saved before news existed":
-- the block-feed function reads the city again.
alter table public.block_feeds add column if not exists news jsonb;

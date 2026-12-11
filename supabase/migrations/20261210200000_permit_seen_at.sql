-- When Haleo last saw each permit in the city's open data (docs/contractor-city-record.md).
-- San José publishes active, under-inspection and expired permits, never finished ones,
-- so a permit that gets signed off simply disappears from the feeds. A status is only
-- shown as current when we saw it recently; an older one may have changed since.
ALTER TABLE public.contractor_permits ADD COLUMN IF NOT EXISTS seen_at TIMESTAMP WITH TIME ZONE;
CREATE INDEX IF NOT EXISTS idx_permits_contractor_seen ON public.contractor_permits(contractor_id, seen_at DESC);

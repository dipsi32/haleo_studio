-- Permit watches now cover permits still in plan review, which the city can
-- cancel before they're issued. A cancelled permit ends the watch.
alter table public.permit_watches drop constraint if exists permit_watches_stop_reason_check;
alter table public.permit_watches
  add constraint permit_watches_stop_reason_check
  check (stop_reason in ('finaled', 'expired', 'cancelled', 'unsubscribed', 'not_found'));

-- Stage 1 concierge (docs/concierge.md): a person at Haleo reaches each
-- contractor on the homeowner's behalf. A request is the brief they already
-- send from /find or /contractors (outreach_batches, one outreach_sends row per
-- contractor); these two tables are the founder's working notes on it.
-- Admins only: RLS on, one policy, has_role('admin'). Nobody else, including
-- the homeowner and the contractor, can read a note or a stage.

create table if not exists public.concierge_requests (
  batch_id uuid primary key references public.outreach_batches (id) on delete cascade,
  -- Set once, by concierge-notify, so a request emails the team only once.
  notified_at timestamptz,
  -- Their home, for setting up visits. Kept here, for the team only: it's
  -- shared with a contractor by a person, once that contractor says yes.
  street text,
  zip text,
  -- The fee, collected by hand (a Stripe payment link) once a visit is booked.
  paid_at timestamptz,
  note text,
  closed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.concierge_contacts (
  send_id uuid primary key references public.outreach_sends (id) on delete cascade,
  stage text not null default 'to_contact'
    check (stage in ('to_contact', 'contacted', 'interested', 'visit_booked', 'passed', 'no_answer')),
  note text,
  contacted_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.concierge_requests enable row level security;
alter table public.concierge_contacts enable row level security;

drop policy if exists "Admins manage concierge requests" on public.concierge_requests;
create policy "Admins manage concierge requests" on public.concierge_requests
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::app_role))
  with check (public.has_role(auth.uid(), 'admin'::app_role));

drop policy if exists "Admins manage concierge contacts" on public.concierge_contacts;
create policy "Admins manage concierge contacts" on public.concierge_contacts
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::app_role))
  with check (public.has_role(auth.uid(), 'admin'::app_role));

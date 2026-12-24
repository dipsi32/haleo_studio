-- Thumbs up or down at the moments people finish something, plus a short survey
-- (docs/feedback.md). Guests can leave it too. One row per answer: the thumb is
-- saved the moment it's tapped, and the survey fills in the same row.
create table if not exists public.app_feedback (
  id uuid primary key,
  -- Where in the product: "find_self", "house_history", "block", "realtor_sent", …
  spot text not null check (spot ~ '^[a-z_]{2,40}$'),
  vote text not null check (vote in ('up', 'down')),
  reasons text[] not null default '{}' check (cardinality(reasons) <= 8),
  comment text check (comment is null or length(comment) <= 1000),
  email text check (email is null or length(email) <= 200),
  path text check (path is null or length(path) <= 300),
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists app_feedback_recent on public.app_feedback (created_at desc);
alter table public.app_feedback enable row level security;
drop policy if exists "Admins read app feedback" on public.app_feedback;
create policy "Admins read app feedback" on public.app_feedback for select to authenticated using (public.has_role(auth.uid(), 'admin'::app_role));

-- Save or update one answer. The browser makes the id; an answer can be changed
-- for an hour after it was first left, and only by the same person (or guest).
create or replace function public.leave_feedback(
  p_id uuid, p_spot text, p_vote text, p_reasons text[], p_comment text, p_email text, p_path text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into app_feedback (id, spot, vote, reasons, comment, email, path, user_id)
  values (p_id, p_spot, p_vote, coalesce(p_reasons, '{}'), nullif(trim(p_comment), ''), nullif(lower(trim(p_email)), ''), p_path, auth.uid())
  on conflict (id) do update
    set vote = excluded.vote, reasons = excluded.reasons, comment = excluded.comment,
        email = excluded.email, updated_at = now()
    where app_feedback.created_at > now() - interval '1 hour'
      and app_feedback.spot = excluded.spot
      and app_feedback.user_id is not distinct from auth.uid();
end $$;
revoke all on function public.leave_feedback(uuid, text, text, text[], text, text, text) from public;
grant execute on function public.leave_feedback(uuid, text, text, text[], text, text, text) to anon, authenticated;

# A bought home history, kept current

Someone who pays for a home's history should never be holding a stale copy, and
should hear when the city's file on their home changes.

## How it works

- **The history is always read fresh.** Buying a history stores only the
  purchase (`home_unlocks`). Every visit reads the city's permit portal again
  (`city-record`), so a permit signed off last month shows as signed off.
- **What changed since you last looked.** On each visit, when the city's full
  file answers (never the open-data fallback), the page calls
  `record_home_seen`. That keeps a few facts per permit in `home_watch`
  (number, plain name, the city's status words, sign-off date, document count)
  and hands back the previous visit's. It reads in the page's own patterns,
  never a card of its own: changes show as the page's notice (`tg-notice`,
  "Since you last looked · Nov 3, 2026"), one line each: a final sign-off, a
  new permit, the city's new status words (quoted, never interpreted), new
  documents. Nothing new rides on the date line ("Read Dec 29, 2026 · Nothing
  new since Nov 3"). Components: `src/components/house/SinceYouLooked.tsx`.
- **The weekly email.** `send-home-changes` runs daily
  (`.github/workflows/home-changes.yml`). It takes up to 40 homes not checked
  in six days, reads each one's city file (one at a time; the city allows one
  search at a time), and emails the owner only the changes not already emailed
  since their last visit (`home_watch.mailed`). If the city doesn't answer, it
  sends nothing and tries again on the next run.
- **In their control.** One switch under the date line, "Weekly check: email
  me if the city's file changes" (`set_home_updates`). Every email has a stop link
  (`/house/history?stop=<token>`, `stop_home_updates`, no sign-in needed).
  Admins opening a home to look into it start with the email off.

Logic: `supabase/functions/_shared/homeChanges.ts` (tested in
`src/lib/homeChanges.test.ts`). Needs `RESEND_API_KEY` and `RESEND_FROM` on the
backend; without them the function does nothing.

## Not done yet

If the city's portal is down, the page still has nothing to show but the
open-data feed. `home_watch` keeps only the facts above, not a copy of the
record, so it can't stand in for it.

## Measuring it

- `history_changes_shown` (`changes`, `kinds`): returning owners, and how often
  there's news.
- `history_updates_toggled` (`on`) and `history_updates_stopped`: who wants the
  email.
- `house_history_opened` with `from: "changes"`: owners the email brought back.
  This is the repeat-use number.

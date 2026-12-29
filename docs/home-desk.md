# Your home, kept: the desk behind each home history

Everything an owner does on a home's history is kept with their account, so on any
device, any time later, they open the home and pick up where they left off. Haleo
is the place their home's to-dos live.

## What's kept (table `home_desk`, one row per person per home)

| What they did | Where | Kept as |
|---|---|---|
| The job list: what's on it, what they took off | Permit cards ("Bundle"), part cards, the list | `jobs`, `jobs_seeded` |
| Asked crews for a quote | Job list → quote request (`QuoteRequest`) | log `asked`: who, what job, when |
| Copied or sent a note we wrote | "Ask about just this one" on an unsigned permit; the notes for buyers, sellers and agents | log `note`: about what, copied or sent, when |
| Downloaded the whole history | "Download everything (PDF)" | log `pdf` |
| Why they're here | The question at the bottom | `intent` |
| The weekly check | The switch under the date | `home_watch.notify` (docs/home-history-updates.md) |

Only their own actions. The city's record is never copied here; it's read fresh each time.
The log keeps up to 200 entries, and the same thing done twice in one day counts once.

## Where it shows

- **On the history page, on a return visit:** "Where you left off", under the date line:
  the job list as it stands, then the last few things they did, with dates, and one link
  back to the job list. It reads the desk as it was when they opened the page, so it holds
  still while they act. Nothing on a first visit, or for a list we started that they
  haven't touched.
- **On the permit itself:** "✓ You copied the note about this one on Dec 12."
- **On the job list:** "✓ You asked Bay Area Roofing Co and Pacific Plumbing on Dec 12."
- **On /account, "Your homes":** one line per home, "2 jobs on your list · asked 2 crews
  Dec 12 · weekly check on", and when they last opened it.

## How it saves

`src/lib/useHomeDesk.ts` loads the row when the history opens, and saves a moment after
each change (to the account, and to this browser as a fallback). A browser that kept a job
list or a quote request before this existed hands it to the account once. Row-level
security: a person reads and writes only their own rows, and only for a home they have
the history of (`has_home_access`). `/account` reads every home's desk through
`my_home_desks()`, which adds the weekly check's state and their last visit.

Logic and words: `src/lib/homeDesk.ts` (tested). Section: `src/components/house/LeftOff.tsx`.

## What it should move

Repeat use of a bought history: `house_history_opened` with `from: "return"`, and actions
after a return visit (`history_joblist_request_opened`, `quote_request_sent`).

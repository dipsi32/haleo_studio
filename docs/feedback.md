# Feedback: thumbs and a short survey

At the moments someone has just finished something, one quiet line asks if it helped, with a thumb up and a thumb down. Tapping one saves the answer right away and opens a small popup: what worked (or what got in the way, five choices each, pick any), one optional line, and an optional email if we can follow up. Closing the popup still counts the thumb. Once answered, the line says "Thanks for telling us." on that device.

## Where it shows (`src/lib/feedback.ts`, `SPOTS`)
| Spot | Where | Prompt |
|---|---|---|
| `find_self` | `/find`, end of "Reach them yourself" | Did this get you what you needed? |
| `house_history` | end of `/house/history` | Was your home's history useful? |
| `block` | end of `/block` | Good to know what's going on nearby? |
| `realtor_sent` | `/realtor`, after a gift is wrapped | Was that easy? |
| `house_paywall` | `/house` and `/house/history` without the history, see below | Can we ask what held you back? |
| `history_checkout_left` | back from Stripe without paying | Changed your mind at the last step? |

Add a spot to `SPOTS` before using it, then drop in `<ThumbsFeedback spot="…" prompt="…" />`.

## Data
- `public.app_feedback` (migration `20261224140000_app_feedback.sql`): spot, vote, reasons, comment, email, path, user (null for guests). Only admins can read it.
- `leave_feedback(...)` (security definer, guests too): the browser makes the id, so the thumb and the survey share one row. An answer can be changed for an hour, only by the same person or guest.

## Reading it
`/admin/feedback` (linked from `/admin`): per spot, the share of thumbs up and the reasons picked most; below, every answer word for word, with a filter for ones that have words or an email.

## Metrics
`feedback_voted` (spot, vote) and `feedback_sent` (spot, vote, reasons, has_comment, has_email). Thumbs-up rate per spot is the quick read on whether a flow lands; the "down" reasons tell us what to fix first.

## "What held you back?" (`NotYetAsk`, `lib/notYet.ts`)
Someone who looked up their home and didn't buy the history gets one question, in a small card at the bottom of the screen. When it appears:
- They backed out of Stripe: straight away, on the page Stripe sends them back to. The browser notes when we send them to Stripe (`sessionStorage`), and that note is used once.
- They've had the offer on screen for 35 seconds.
- On a computer, their mouse heads for the tab bar.

It never shows to someone who owns the history, over a partial record, or more than once in 30 days on the same device, whether they answered or closed it.

The card lists the reasons (tap any): a quick look, not worth $4.99 yet, wanted to see more first, not what I was looking for, not sure I trust it yet, and I'll come back to it. Two only show when they fit: "didn't want to make an account" (they reached sign-in) and "something went wrong paying" (back from Stripe). One optional line asks "What would have made it a yes?", and there's an optional email for a reply. Answers are saved as vote `down` under the two spots above.

Events: `paywall_ask_shown` (from, trigger: dwell, exit or checkout), `paywall_ask_sent` (reasons, has_comment, has_email), `paywall_ask_dismissed`.

Fixed alongside it: Stripe's cancel link used to carry `?paid=1`, so backing out showed "Payment received. Opening your home's history…" and then claimed the payment had gone through. The return path no longer carries it; the server adds `paid=1` to the success link only.

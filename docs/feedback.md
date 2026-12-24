# Feedback: thumbs and a short survey

At the moments someone has just finished something, one quiet line asks if it helped, with a thumb up and a thumb down. Tapping one saves the answer right away and opens a small popup: what worked (or what got in the way, five choices each, pick any), one optional line, and an optional email if we can follow up. Closing the popup still counts the thumb. Once answered, the line says "Thanks for telling us." on that device.

## Where it shows (`src/lib/feedback.ts`, `SPOTS`)
| Spot | Where | Prompt |
|---|---|---|
| `find_self` | `/find`, end of "Reach them yourself" | Did this get you what you needed? |
| `house_history` | end of `/house/history` | Was your home's history useful? |
| `block` | end of `/block` | Good to know what's going on nearby? |
| `realtor_sent` | `/realtor`, after a gift is wrapped | Was that easy? |

Add a spot to `SPOTS` before using it, then drop in `<ThumbsFeedback spot="…" prompt="…" />`.

## Data
- `public.app_feedback` (migration `20261224140000_app_feedback.sql`): spot, vote, reasons, comment, email, path, user (null for guests). Only admins can read it.
- `leave_feedback(...)` (security definer, guests too): the browser makes the id, so the thumb and the survey share one row. An answer can be changed for an hour, only by the same person or guest.

## Reading it
`/admin/feedback` (linked from `/admin`): per spot, the share of thumbs up and the reasons picked most; below, every answer word for word, with a filter for ones that have words or an email.

## Metrics
`feedback_voted` (spot, vote) and `feedback_sent` (spot, vote, reasons, has_comment, has_email). Thumbs-up rate per spot is the quick read on whether a flow lands; the "down" reasons tell us what to fix first.

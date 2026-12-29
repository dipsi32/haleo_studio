// A bought history, kept current (docs/home-history-updates.md), in the page's own
// patterns: what changed since their last visit as a notice (tg-notice), "nothing new"
// on the date line, and the weekly email as one quiet switch under it. Logic in
// supabase/functions/_shared/homeChanges.ts; the visit is recorded by useHomeWatch.
import { Switch } from "@/components/ui/switch";
import { changeText, shortDate } from "../../../supabase/functions/_shared/homeChanges";
import type { HomeWatch } from "@/lib/useHomeWatch";

/** For the date line: "Nothing new since Mar 3", when they've been here before and nothing changed. */
export const quietSince = (w: HomeWatch | null): string | null =>
  w && !w.first && w.seenAt && !w.changes.length ? `Nothing new since ${shortDate(w.seenAt).replace(/, \d{4}$/, "")}` : null;

/** The weekly email, as one line with a switch. Only when we have an address to write to. */
export function WatchSwitch({ watch, onNotify }: { watch: HomeWatch; onNotify: (on: boolean) => void }) {
  if (!watch.canEmail) return null;
  return (
    <div className="mt-3 flex items-center gap-3 print:hidden">
      <Switch id="home-watch" checked={watch.notify} onCheckedChange={onNotify} aria-describedby="home-watch-note" />
      <label htmlFor="home-watch" className="cursor-pointer text-[14px] leading-snug text-[color:var(--muted)]">
        <span id="home-watch-note">Weekly check: email me if the city's file changes</span>
      </label>
    </div>
  );
}

/** What changed since their last visit: the page's notice, one line per change. Nothing when nothing changed. */
export function WatchNews({ watch }: { watch: HomeWatch }) {
  if (watch.first || !watch.changes.length || !watch.seenAt) return null;
  return (
    <div className="tg-notice mt-6 print:hidden" role="status">
      <span className="tg-notice-tag">Since you last looked · {shortDate(watch.seenAt)}</span>
      <ul className="space-y-1">
        {watch.changes.map((c) => (
          <li key={`${c.kind}:${c.permit}`}>{changeText(c)}</li>
        ))}
      </ul>
      <span className="tg-src mt-2 !ml-0">Public record</span>
    </div>
  );
}

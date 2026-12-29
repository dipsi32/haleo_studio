// What changed in the city's file since the owner last opened this history, and
// the switch for the weekly email (docs/home-history-updates.md). Logic in
// supabase/functions/_shared/homeChanges.ts; the visit is recorded by useHomeWatch.
import {
  changeText,
  sinceLine,
} from "../../../supabase/functions/_shared/homeChanges";
import type { HomeWatch } from "@/lib/useHomeWatch";

function EmailSwitch({
  on,
  onChange,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px]">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 shrink-0 accent-foreground"
      />
      <span>Email me when the city's file on this home changes</span>
    </label>
  );
}

export function SinceYouLooked({
  watch,
  onNotify,
}: {
  watch: HomeWatch;
  onNotify: (on: boolean) => void;
}) {
  const toggle = watch.canEmail ? (
    <EmailSwitch on={watch.notify} onChange={onNotify} />
  ) : null;

  if (watch.first) {
    if (!toggle) return null;
    return (
      <section className="mt-6 rounded-2xl border border-border bg-card px-4 py-3.5 shadow-soft print:hidden">
        <p className="text-[15px] font-semibold leading-snug">
          We'll check the city's file on this home every week.
        </p>
        <p className="mt-1 text-[15px] leading-snug text-foreground/75">
          If a permit gets its final sign-off or a new one is filed, we'll email
          you what changed. If nothing changes, you won't hear from us.
        </p>
        {toggle}
      </section>
    );
  }

  const n = watch.changes.length;
  const since = watch.seenAt ? sinceLine(watch.seenAt, n) : null;
  if (!n) {
    return (
      <section className="mt-6 rounded-2xl border border-border bg-card px-4 py-3 print:hidden">
        {since && (
          <p className="text-[15px] leading-snug text-foreground/75">{since}</p>
        )}
        {toggle}
      </section>
    );
  }
  return (
    <section
      className="mt-6 rounded-2xl border border-accent/50 bg-accent/[0.08] px-4 py-3.5 print:hidden"
      aria-live="polite"
    >
      {since && <p className="eyebrow">{since}</p>}
      <ul className="mt-2 space-y-1.5">
        {watch.changes.map((c) => (
          <li
            key={`${c.kind}:${c.permit}`}
            className="flex gap-2.5 text-[15px] leading-snug"
          >
            <span
              aria-hidden
              className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-foreground/60"
            />
            <span>{changeText(c)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[13px] text-muted-foreground">
        Public record: the City of San José's permit file, read today.
      </p>
      {toggle}
    </section>
  );
}

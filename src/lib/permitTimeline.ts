// One line on /find: how long permits like theirs took to be approved in their
// ZIP, from the city's own application and issue dates. Our read, with the
// sample size, and never shown on fewer than MIN_SAMPLE permits.
// The dates come from the permit-timeline edge function. Pure; tested in permitTimeline.test.ts.

export const MIN_SAMPLE = 20;

export const median = (xs: number[]): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** 3 → "about 3 days", 40 → "about 6 weeks", 120 → "about 4 months". */
export const sayDuration = (days: number): string => {
  if (days < 14) return `about ${Math.max(1, Math.round(days))} day${Math.round(days) === 1 ? "" : "s"}`;
  if (days < 63) return `about ${Math.round(days / 7)} weeks`;
  const m = Math.round(days / 30.4);
  return `about ${m} month${m === 1 ? "" : "s"}`;
};

/** text: what the city's dates say. so: what to do with it, like a friend would tell you. detail: how we know. */
export type TimelineLine = { text: string; so: string; detail: string; n: number };

const tenths = (share: number) => Math.round(share * 10);

/**
 * "In 95124, 6 in 10 kitchen permits were approved the day they were applied
 * for. The ones that went through plan review took about 8 weeks."
 * Small jobs are often approved over the counter and big ones go through plan
 * review, so one median would mislead both. Each group is said on its own.
 * `permits` is how the job's permits are named ("kitchen permits").
 */
export const timelineLine = (input: { days: number[]; zip: string; permits: string; since?: string | null }): TimelineLine | null => {
  const { days, zip, permits } = input;
  if (days.length < MIN_SAMPLE) return null;
  const same = days.filter((d) => d <= 1);
  const reviewed = days.filter((d) => d > 1);
  const share = same.length / days.length;
  const mid = median(reviewed);
  let text: string;
  let so: string;
  if (share >= 0.8 || mid === null) {
    text = `In ${zip}, most ${permits} were approved the day they were applied for.`;
    so = "So if anyone tells you the permit will hold you up for weeks, ask them why yours would be different.";
  } else if (share <= 0.2) {
    text = `In ${zip}, ${permits} took ${sayDuration(median(days)!)} from application to approval.`;
    so = "That wait starts the day your contractor files, not the day they start. Ask each one when they'd file.";
  } else {
    so = "Ask each contractor which kind yours will be. If it needs plan review, ask when they'd file, because the wait starts then.";
    const said = tenths(share) === 10 ? "Most" : `${tenths(share)} in 10`;
    text = `In ${zip}, ${said} ${permits} were approved the day they were applied for.`;
    if (reviewed.length >= REVIEWED_MIN) text += ` The ones that went through plan review took ${sayDuration(mid)}.`;
  }
  const when = input.since ? ` issued since ${monthYear(input.since)}` : "";
  return { text, so, detail: `We counted this ourselves, from the city's application and approval dates on ${days.length} recent permits${when}.`, n: days.length };
};

/** Below this, the plan-review group is too small to put a number on. */
export const REVIEWED_MIN = 8;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthYear = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

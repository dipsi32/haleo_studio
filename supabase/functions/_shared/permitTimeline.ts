// How long permits like yours took to be approved here: the city's own dates.
// The open-data feeds have no application date, so for a sample of recent
// residential permits of this kind in this ZIP we read each one's record on
// the city's portal (applied → issued). Pure: tested in src/lib/permitTimeline.test.ts.

/** Words in the permit's own name that mark each kind of job. Jobs not listed get no line. */
export const TIMELINE_WORDS: Record<string, string[]> = {
  kitchen: ["kitchen"],
  bathroom: ["bath"],
  adu: ["adu", "accessory dwelling", "addition"],
  garage: ["garage conv", "adu"],
  roof: ["roof"],
  plumbing: ["plumb", "repipe", "water heater", "sewer"],
  electrical: ["electric", "panel", "evcs", "ev charg", "service upgrade"],
  hvac: ["hvac", "furnace", "heat pump", "a/c", "air cond"],
  windows: ["window"],
};

/** Whole days from applied to issued, or null when either date is missing or out of order. */
export const daysBetween = (applied: string | null, issued: string | null): number | null => {
  if (!applied || !issued) return null;
  const d = Math.round((Date.parse(`${issued}T00:00:00Z`) - Date.parse(`${applied}T00:00:00Z`)) / 864e5);
  return Number.isFinite(d) && d >= 0 && d < 3 * 365 ? d : null;
};

/**
 * When the application really started: the portal's "in" date, or an earlier
 * intake step (e-submissions can sit in "Application Received" for weeks
 * before the folder's in-date). Steps after the issue date are inspections, not intake.
 */
export const appliedOf = (inDate: string | null, stepStarts: (string | null)[], issued: string | null): string | null => {
  const before = [inDate, ...stepStarts].filter((d): d is string => !!d && (!issued || d <= issued));
  return before.length ? before.sort()[0] : null;
};

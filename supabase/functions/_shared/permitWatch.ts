// "Keep me posted" on a permit: what changed since we last looked, in plain words.
//
// Source: the city's own permit portal (permits.sanjoseca.gov), which lists
// every step on a permit (reviews, each inspection, the final) with dates.
// It updates the same day an inspector logs a visit; the open-data feeds lag
// by a day. We check a few times a day and email only when something moved.
//
// Honest by construction: the portal says a step is "Closed", which we say as
// "marked done", never "passed". Expiry dates are the city's. No code rules.
// Pure (no Deno, no fetch): tested in src/lib/permitWatch.test.ts.

export type Step = { name: string; status: string; end: string | null };

export type Snapshot = {
  status: string | null;
  issued: string | null;
  finaled: string | null;
  expires: string | null;
  steps: Step[];
};

/** "06/11/2021" → "2021-06-11" */
export const isoDate = (d?: string | null): string | null => {
  const m = String(d ?? "").match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
};

// Paperwork steps, not visits to the house: never worth an email on their own.
const PAPERWORK = /application|completeness|review|issuance|intake|fee|plan check|routing|resubmit/i;
export const isInspection = (name: string) => !PAPERWORK.test(name);
export const isFinal = (name: string) => /\bfinal\b/i.test(name);

/** The portal's folder and process records, as a snapshot we can compare. */
// deno-lint-ignore no-explicit-any
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the city's JSON is untyped; every field is read defensively.
export const snapshotOf = (folder: any, processes: any[]): Snapshot => ({
  status: folder?.validStatus?.description ?? null,
  issued: isoDate(folder?.folder?.issueDate),
  finaled: isoDate(folder?.folder?.finalDate),
  expires: isoDate(folder?.folder?.expiryDate),
  steps: (processes ?? [])
    .map((p) => ({ name: String(p?.name ?? "").trim(), status: String(p?.status ?? ""), end: isoDate(p?.endDate) }))
    .filter((s) => s.name),
});

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-09-23" → "Sep 23" (with the year when it isn't this one). */
export const day = (iso: string | null, now: Date): string => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${y !== now.getUTCFullYear() ? `, ${y}` : ""}`;
};

/** "U/F Plumbing" → "underfloor plumbing"; "Building Final" → "building final". */
export const stepWords = (name: string): string =>
  name
    .replace(/\bU\/F\b/gi, "underfloor")
    .replace(/\bU\/G\b/gi, "underground")
    .replace(/\bT-bar\b/gi, "ceiling grid")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const done = (s: Step) => /closed|complete|approved|passed/i.test(s.status);

export type Change = { kind: "done" | "finaled" | "expiring" | "expired"; line: string };

export type Diff = {
  changes: Change[];
  /** Set when we just warned about the expiry date, so it's said once. */
  warnedExpiry: boolean;
  /** Watching is over: the permit is finaled or has expired. */
  stop: "finaled" | "expired" | null;
};

const DAY_MS = 864e5;

export const diffWatch = (prev: Snapshot, next: Snapshot, now: Date, alreadyWarned: boolean): Diff => {
  const changes: Change[] = [];
  const before = new Map(prev.steps.map((s) => [s.name, s]));
  const finalStep = next.steps.find((s) => isFinal(s.name) && done(s));
  const finaled = next.finaled ?? (finalStep ? finalStep.end : null);

  if (finaled && !prev.finaled && !prev.steps.some((s) => isFinal(s.name) && done(s))) {
    changes.push({ kind: "finaled", line: `Finaled. The city marked the final inspection done${finalStep?.end || next.finaled ? ` on ${day(next.finaled ?? finalStep!.end, now)}` : ""}. This permit is closed; nothing left to chase.` });
    return { changes, warnedExpiry: alreadyWarned, stop: "finaled" };
  }

  for (const s of next.steps) {
    if (!isInspection(s.name) || isFinal(s.name) || !done(s)) continue;
    const was = before.get(s.name);
    if (was && done(was)) continue;
    changes.push({ kind: "done", line: `The city marked the ${stepWords(s.name)} inspection done${s.end ? ` on ${day(s.end, now)}` : ""}.` });
  }

  let warnedExpiry = alreadyWarned;
  if (next.expires) {
    // Whole days between today and the expiry date (both as calendar dates).
    const left = Math.round((Date.parse(`${next.expires}T00:00:00Z`) - Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`)) / DAY_MS);
    if (left < 0) {
      changes.push({ kind: "expired", line: `This permit expired on ${day(next.expires, now)} without a final inspection. The contractor who pulled it is the first call to close it out.` });
      return { changes, warnedExpiry, stop: "expired" };
    }
    if (left <= 30 && !alreadyWarned) {
      changes.push({ kind: "expiring", line: `This permit expires on ${day(next.expires, now)}, in ${left === 1 ? "1 day" : `${left} days`}, and the final inspection isn't done yet. Worth asking when it's booked.` });
      warnedExpiry = true;
    }
  }
  return { changes, warnedExpiry, stop: null };
};

/** Where it stands right now, for the first email: what's done, what's still open. */
export const standing = (snap: Snapshot, now: Date): { done: string[]; open: string[] } => {
  const visits = snap.steps.filter((s) => isInspection(s.name));
  return {
    done: visits.filter(done).map((s) => `${s.name}${s.end ? `, ${day(s.end, now)}` : ""}`),
    open: visits.filter((s) => !done(s)).map((s) => s.name),
  };
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export type Email = { subject: string; text: string; html: string };

const shell = (lead: string, body: string[], button: { label: string; href: string } | null, foot: string): string =>
  `<!doctype html><html><body style="margin:0;background:#fff;font-family:Figtree,-apple-system,Segoe UI,Roboto,sans-serif;color:#222">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 4px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#6a6a6a">Haleo · your permit</p>
<p style="margin:0 0 16px;font-size:22px;font-weight:600;line-height:1.2">${esc(lead)}</p>
${body.map((b) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.45">${esc(b)}</p>`).join("\n")}
${button ? `<p style="margin:20px 0"><a href="${esc(button.href)}" style="display:inline-block;background:#222;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:12px">${esc(button.label)}</a></p>` : ""}
<p style="margin:24px 0 0;padding-top:12px;border-top:1px solid #ebebeb;font-size:12px;line-height:1.4;color:#6a6a6a">${foot}</p>
</div></body></html>`;

/** The first email: where it stands today, and (when they aren't signed in) one tap to confirm. */
export const firstEmail = (w: { what: string; street: string; permit: string }, snap: Snapshot, now: Date, links: { confirm: string | null; stop: string; house: string }): Email => {
  const st = standing(snap, now);
  const lines = [
    st.done.length ? `Done so far: ${st.done.join("; ")}.` : "No inspections are marked done yet.",
    st.open.length ? `Still open: ${st.open.join("; ")}.` : "",
    links.confirm
      ? "Tap below and we'll check the city's record a few times a day and email you only when something changes: an inspection marked done, the final, or an expiry date coming up."
      : "You're set. We'll check the city's record a few times a day and email you only when something changes: an inspection marked done, the final, or an expiry date coming up.",
  ].filter(Boolean);
  const lead = `${w.what} at ${w.street}: where it stands today.`;
  const foot = `From the City of San José's permit record, permit ${esc(w.permit)}. Haleo reads public records; it doesn't inspect or vouch for anyone's work. <a href="${esc(links.stop)}" style="color:#6a6a6a">Stop these emails</a>.`;
  return {
    subject: links.confirm ? `Confirm: updates on your ${w.what.toLowerCase()} permit` : `Watching your ${w.what.toLowerCase()} permit`,
    text: [lead, "", ...lines, "", links.confirm ? `Keep me posted: ${links.confirm}` : `See the record: ${links.house}`, "", `Stop these emails: ${links.stop}`].join("\n"),
    html: shell(lead, lines, links.confirm ? { label: "Keep me posted", href: links.confirm } : { label: "See the record", href: links.house }, foot),
  };
};

/** An update: only what changed, in plain words, with the next useful move. */
export const updateEmail = (w: { what: string; street: string; permit: string }, diff: Diff, links: { stop: string; house: string; find: string }): Email => {
  const lines = diff.changes.map((c) => c.line);
  const lead = diff.stop === "finaled" ? `${w.what} at ${w.street} is finaled.` : diff.stop === "expired" ? `${w.what} at ${w.street} expired.` : `News on the ${w.what.toLowerCase()} at ${w.street}.`;
  const button = diff.stop === "expired" ? { label: "Find someone to close it out", href: links.find } : { label: "See the record", href: links.house };
  const tail = diff.stop ? "That's the last email about this permit." : "We'll keep watching and write again only when something changes.";
  const foot = `From the City of San José's permit record, permit ${esc(w.permit)}. Haleo reads public records; it doesn't inspect or vouch for anyone's work.${diff.stop ? "" : ` <a href="${esc(links.stop)}" style="color:#6a6a6a">Stop these emails</a>.`}`;
  return {
    subject: diff.stop === "finaled" ? `Finaled: your ${w.what.toLowerCase()} permit` : diff.stop === "expired" ? `Expired: your ${w.what.toLowerCase()} permit` : `Update on your ${w.what.toLowerCase()} permit`,
    text: [lead, "", ...lines, "", tail, "", `${button.label}: ${button.href}`, ...(diff.stop ? [] : ["", `Stop these emails: ${links.stop}`])].join("\n"),
    html: shell(lead, [...lines, tail], button, foot),
  };
};

// "Keep me posted" on a permit: what changed since we last looked, in plain words.
//
// Source: the city's own permit portal (permits.sanjoseca.gov), which lists
// every step on a permit (plan reviews, each inspection, the final) with
// dates and the city staff assigned. It updates the same day; the open-data
// feeds lag by a day and only list permits once they're issued. We check a
// few times a day and email only when something moved:
//   - while in plan review: a review asks for changes ("Waiting for
//     resubmittal"), the city receives the changes, the permit is ready to
//     issue, the permit is issued;
//   - once issued: an inspection marked done, the final, expiry.
//
// Honest by construction: the portal says a step is "Closed", which we say as
// "marked done", never "passed". We name the review and the reviewer the city
// lists; the corrections themselves aren't public, so we link to the city's
// page for the permit rather than guess at them. No code rules.
// Pure (no Deno, no fetch): tested in src/lib/permitWatch.test.ts.

export type Step = { name: string; status: string; end: string | null; start?: string | null; who?: string | null; whoEmail?: string | null };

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

// Paperwork steps, not visits to the house: never worth an "inspection" email.
const PAPERWORK = /application|completeness|review|issuance|intake|fee|plan check|routing|resubmit|clearance|conformance|refund|notice|address assignment|coordination|tracking|received|submittal|letter/i;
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
    .map((p) => ({
      name: String(p?.name ?? "").trim(),
      status: String(p?.status ?? ""),
      end: isoDate(p?.endDate),
      start: isoDate(p?.startDate),
      who: p?.assignedUser ? String(p.assignedUser).trim() : null,
      whoEmail: p?.assignedUserEmail ? String(p.assignedUserEmail).trim() : null,
    }))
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
/** A plan review the city sent back: "Waiting for resubmittal". */
export const wantsChanges = (s: Step) => /waiting for resubmittal/i.test(s.status);
const gotChanges = (s: Step) => /resubmittal received/i.test(s.status);
const readyToIssue = (status: string | null) => /ready to issue/i.test(status ?? "");
const cancelled = (status: string | null) => /cancel|withdrawn|\bvoid/i.test(status ?? "");

/** "Building Plan Review" → "building plan review"; "Application Completeness Check (DW)" → "application completeness check". */
export const reviewWords = (name: string): string =>
  stepWords(name.replace(/\s*\([^)]*\)\s*$/, "")).replace(/^rs /, "").replace(/^pw /, "public works ").replace(/^ce - /, "");

/** Someone on the city's staff, not a shared inbox ("Permit Specialist", "BP Supervisor"). */
const person = (s: Step) => (s.who && !/specialist|supervisor|team|permit|staff|counter|^bp\b/i.test(s.who) ? s.who : null);

export type Change = { kind: "done" | "finaled" | "expiring" | "expired" | "corrections" | "resubmitted" | "ready" | "issued" | "cancelled"; line: string };

export type Diff = {
  changes: Change[];
  /** Set when we just warned about the expiry date, so it's said once. */
  warnedExpiry: boolean;
  /** Watching is over: the permit is finaled, has expired, or was cancelled. */
  stop: "finaled" | "expired" | "cancelled" | null;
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

  if (cancelled(next.status) && !cancelled(prev.status)) {
    changes.push({ kind: "cancelled", line: "The city's record now shows this permit as cancelled. If that's a surprise, the contractor or designer who filed it will know why." });
    return { changes, warnedExpiry: alreadyWarned, stop: "cancelled" };
  }

  // Plan review: a review sent back for changes, then the changes received.
  for (const s of next.steps) {
    const was = before.get(s.name);
    if (wantsChanges(s) && !(was && wantsChanges(was))) {
      const who = person(s);
      changes.push({
        kind: "corrections",
        line: `The city's ${reviewWords(s.name)} is waiting for changes${s.start ? ` (open since ${day(s.start, now)})` : ""}. ${who ? `The reviewer is ${who}${s.whoEmail ? `, ${s.whoEmail}` : ""}. ` : ""}Whoever filed the plans, usually your contractor or designer, gets the city's comments. Worth asking them today.`,
      });
    } else if (gotChanges(s) && !(was && gotChanges(was))) {
      changes.push({ kind: "resubmitted", line: `The city received the changes for the ${reviewWords(s.name)}. It's back in review.` });
    }
  }

  if (next.issued && !prev.issued) {
    changes.push({ kind: "issued", line: `The city issued the permit on ${day(next.issued, now)}. From here, work can go ahead and inspections can be booked.` });
  } else if (!next.issued && readyToIssue(next.status) && !readyToIssue(prev.status)) {
    changes.push({ kind: "ready", line: "Plan review is done: the city shows this permit as ready to issue. Fees are usually what's left before it's issued." });
  }

  // Inspections happen only once a permit is issued.
  for (const s of next.issued ? next.steps : []) {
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
export const standing = (snap: Snapshot, now: Date): { done: string[]; open: string[]; changes: string[] } => {
  const visits = snap.issued ? snap.steps.filter((s) => isInspection(s.name)) : [];
  return {
    done: visits.filter(done).map((s) => `${s.name}${s.end ? `, ${day(s.end, now)}` : ""}`),
    open: visits.filter((s) => !done(s)).map((s) => s.name),
    /** Reviews the city sent back and is waiting on. */
    changes: snap.steps.filter(wantsChanges).map((s) => reviewWords(s.name)),
  };
};

const WHAT_WE_SEND = "a review asking for changes, the permit issued, an inspection marked done, the final, or an expiry date coming up";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export type Email = { subject: string; text: string; html: string };

const shell = (lead: string, body: string[], button: { label: string; href: string } | null, foot: string): string =>
  `<!doctype html><html><body style="margin:0;background:#fff;font-family:Figtree,-apple-system,Segoe UI,Roboto,sans-serif;color:#222">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 18px;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:24px;letter-spacing:-0.02em;line-height:1;color:#26211a">haleo<span style="color:#b45309">.</span></p>
<p style="margin:0 0 4px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#b45309">Your permit</p>
<p style="margin:0 0 16px;font-size:22px;font-weight:600;line-height:1.2">${esc(lead)}</p>
${body.map((b) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.45">${esc(b)}</p>`).join("\n")}
${button ? `<p style="margin:20px 0"><a href="${esc(button.href)}" style="display:inline-block;background:#222;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:12px">${esc(button.label)}</a></p>` : ""}
<p style="margin:24px 0 0;padding-top:12px;border-top:1px solid #ebebeb;font-size:12px;line-height:1.4;color:#6a6a6a">${foot}</p>
</div></body></html>`;

/** The first email: where it stands today, and (when they aren't signed in) one tap to confirm. */
export const firstEmail = (w: { what: string; street: string; permit: string }, snap: Snapshot, now: Date, links: { confirm: string | null; stop: string; house: string; city?: string }): Email => {
  const st = standing(snap, now);
  const lines = [
    ...(snap.issued
      ? [st.done.length ? `Done so far: ${st.done.join("; ")}.` : "No inspections are marked done yet.", st.open.length ? `Still open: ${st.open.join("; ")}.` : ""]
      : [
          `It's with the city for plan review${snap.status ? ` (the city's status: ${snap.status})` : ""}.`,
          st.changes.length ? `Waiting for changes: ${st.changes.join("; ")}. Whoever filed the plans gets the city's comments.` : "No review is waiting on changes right now.",
        ]),
    links.confirm
      ? `Tap below and we'll check the city's record a few times a day and email you only when something changes: ${WHAT_WE_SEND}.`
      : `You're set. We'll check the city's record a few times a day and email you only when something changes: ${WHAT_WE_SEND}.`,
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
export const updateEmail = (w: { what: string; street: string; permit: string }, diff: Diff, links: { stop: string; house: string; find: string; city?: string }): Email => {
  const lines = diff.changes.map((c) => c.line);
  const has = (k: Change["kind"]) => diff.changes.some((c) => c.kind === k);
  const what = w.what.toLowerCase();
  const lead =
    diff.stop === "finaled" ? `${w.what} at ${w.street} is finaled.`
    : diff.stop === "expired" ? `${w.what} at ${w.street} expired.`
    : diff.stop === "cancelled" ? `${w.what} at ${w.street} shows as cancelled.`
    : has("corrections") ? `The city asked for changes on the ${what} at ${w.street}.`
    : has("issued") ? `${w.what} at ${w.street} is issued.`
    : has("ready") ? `${w.what} at ${w.street} is ready to issue.`
    : `News on the ${what} at ${w.street}.`;
  const button =
    diff.stop === "expired" ? { label: "Find someone to close it out", href: links.find }
    : links.city && (has("corrections") || has("resubmitted") || has("ready") || has("issued")) ? { label: "See it on the city's page", href: links.city }
    : { label: "See the record", href: links.house };
  const tail = diff.stop ? "That's the last email about this permit." : "We'll keep watching and write again only when something changes.";
  const foot = `From the City of San José's permit record, permit ${esc(w.permit)}. Haleo reads public records; it doesn't inspect or vouch for anyone's work.${diff.stop ? "" : ` <a href="${esc(links.stop)}" style="color:#6a6a6a">Stop these emails</a>.`}`;
  return {
    subject:
      diff.stop === "finaled" ? `Finaled: your ${what} permit`
      : diff.stop === "expired" ? `Expired: your ${what} permit`
      : diff.stop === "cancelled" ? `Cancelled: your ${what} permit`
      : has("corrections") ? `The city asked for changes: your ${what} permit`
      : has("issued") ? `Issued: your ${what} permit`
      : has("ready") ? `Ready to issue: your ${what} permit`
      : `Update on your ${what} permit`,
    text: [lead, "", ...lines, "", tail, "", `${button.label}: ${button.href}`, ...(diff.stop ? [] : ["", `Stop these emails: ${links.stop}`])].join("\n"),
    html: shell(lead, [...lines, tail], button, foot),
  };
};

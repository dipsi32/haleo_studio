// "Check on a permit you applied for" ($19, /permit-check): where one permit
// stands today, who has it, and what to do next, read from the city's own
// portal record (the same snapshot permit alerts compare: _shared/permitWatch.ts).
//
// Free: the headline and who has it (`preview`). Paid: every step in plain
// words, the reviewer the city lists, what to do next, and a message already
// written (`permitCheck`).
//
// Honest by construction, like the alerts: a step the portal calls "Closed" is
// "Done", never "passed"; the corrections themselves aren't public, so we
// never guess at them; no code rules and no time estimates we didn't read.
// Pure (no Deno, no fetch): tested in src/lib/permitCheck.test.ts.
import { day, isFinal, isInspection, reviewWords, stepWords, wantsChanges, type Snapshot, type Step } from "./permitWatch.ts";

export type CheckStage = "review" | "changes" | "ready" | "issued" | "inspections" | "finaled" | "expired" | "cancelled";
/** Whose move it is: the city's, yours (you or whoever filed it for you), or nobody's. */
export type CheckWho = "city" | "you" | "nobody";
export type StepState = "done" | "changes" | "received" | "open" | "not_started";

export type CheckStep = { name: string; state: StepState; label: string; date: string | null; days: number | null; who: string | null; whoEmail: string | null; kind: "review" | "inspection" | "other" };

export type Preview = { stage: CheckStage; who: CheckWho; headline: string; sub: string };

export type PermitCheck = Preview & {
  steps: CheckStep[];
  next: string[];
  /** A message already written, for whoever filed the permit. Null when nothing needs asking. */
  message: { to: string; text: string } | null;
  /** The reviewer the city lists on a review that's waiting on changes. */
  reviewer: { name: string; email: string | null } | null;
  expires: string | null;
};

const DAY_MS = 864e5;
const done = (s: Step) => /closed|complete|approved|passed/i.test(s.status);
const received = (s: Step) => /resubmittal received/i.test(s.status);
const notStarted = (s: Step) => !s.status.trim() || /not started|pending|scheduled/i.test(s.status);
const cancelled = (status: string | null) => /cancel|withdrawn|\bvoid/i.test(status ?? "");
const readyToIssue = (status: string | null) => /ready to issue/i.test(status ?? "");
// Plan reviews, not the city's own paperwork after them ("Issuance Review").
const isReview = (s: Step) => !isInspection(s.name) && /review|plan check|completeness/i.test(s.name) && !/issuance/i.test(s.name);
/** Someone on the city's staff, not a shared inbox. */
const person = (s: Step) => (s.who && !/specialist|supervisor|team|permit|staff|counter|^bp\b/i.test(s.who) ? s.who : null);
const daysSince = (iso: string | null | undefined, now: Date) => (iso ? Math.max(0, Math.floor((Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`) - Date.parse(`${iso}T00:00:00Z`)) / DAY_MS)) : null);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

const LABEL: Record<StepState, string> = { done: "Done", changes: "Waiting on changes", received: "Changes received", open: "Open", not_started: "Not started" };

export function stepsOf(snap: Snapshot, now: Date): CheckStep[] {
  return snap.steps.map((s) => {
    const state: StepState = done(s) ? "done" : wantsChanges(s) ? "changes" : received(s) ? "received" : notStarted(s) ? "not_started" : "open";
    const kind = isReview(s) ? "review" : isInspection(s.name) ? "inspection" : "other";
    return {
      name: kind === "review" ? cap(reviewWords(s.name)) : cap(stepWords(s.name)),
      state,
      label: kind === "review" && state === "open" ? "With the city" : LABEL[state],
      date: state === "done" ? s.end : (s.start ?? null),
      days: state === "done" || state === "not_started" ? null : daysSince(s.start, now),
      // Who has it, only while it's open: a finished step's staff name is noise.
      who: state === "done" ? null : person(s),
      whoEmail: state === "done" || !person(s) ? null : (s.whoEmail ?? null),
      kind,
    };
  });
}

/** Where it stands, in one line, and whose move it is. Shown free. */
export function preview(snap: Snapshot, now: Date): Preview {
  const steps = stepsOf(snap, now);
  const finalStep = snap.steps.find((s) => isFinal(s.name) && done(s));
  const finaled = snap.finaled ?? finalStep?.end ?? null;
  if (cancelled(snap.status)) return { stage: "cancelled", who: "nobody", headline: "The city shows this permit as cancelled", sub: "If that's a surprise, whoever filed it will know why." };
  if (finaled) return { stage: "finaled", who: "nobody", headline: "Finaled. Nothing left to chase.", sub: `The city marked the final inspection done${finaled ? ` on ${day(finaled, now)}` : ""}.` };
  if (snap.expires && Date.parse(`${snap.expires}T00:00:00Z`) < Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`))
    return { stage: "expired", who: "you", headline: "It expired before the final inspection", sub: `The city lists it as expired on ${day(snap.expires, now)}, with the final not marked done.` };

  if (!snap.issued) {
    const waiting = steps.filter((s) => s.state === "changes");
    if (waiting.length) {
      const w = waiting[0];
      return {
        stage: "changes",
        who: "you",
        headline: "The city is waiting on changes from your side",
        sub: `The ${w.name.toLowerCase()} asked for changes${w.date ? ` on ${day(w.date, now)}` : ""}${w.days !== null ? `, ${plural(w.days, "day")} ago` : ""}. Whoever filed the plans has the city's comments.`,
      };
    }
    if (readyToIssue(snap.status)) return { stage: "ready", who: "you", headline: "Plan review is done. It's ready to issue.", sub: "Fees are usually what's left before the city issues it." };
    const reviews = steps.filter((s) => s.kind === "review");
    const finished = reviews.filter((s) => s.state === "done").length;
    if (reviews.length && finished === reviews.length)
      return { stage: "review", who: "city", headline: "Plan review is done. The city is getting it ready to issue.", sub: `${reviews.length === 1 ? "The review is" : reviews.length === 2 ? "Both reviews are" : `All ${reviews.length} reviews are`} marked done. Nothing is waiting on you right now.` };
    return {
      stage: "review",
      who: "city",
      headline: "It's with the city, in plan review",
      sub: reviews.length ? `${finished} of ${plural(reviews.length, "review")} done. Nothing is waiting on you right now.` : "Nothing is waiting on you right now.",
    };
  }

  const visits = steps.filter((s) => s.kind === "inspection");
  const marked = visits.filter((s) => s.state === "done").length;
  if (!marked) return { stage: "issued", who: "you", headline: "Issued. Next is the first inspection.", sub: `The city issued it on ${day(snap.issued, now)}. Inspections are booked by whoever pulled the permit.` };
  return { stage: "inspections", who: "you", headline: `${plural(marked, "inspection")} done. The final is still open.`, sub: `The last one marked done: ${visits.filter((s) => s.state === "done").slice(-1)[0].name.toLowerCase()}.` };
}

/** The whole read: every step, what to do next, and the message to send. */
export function permitCheck(snap: Snapshot, now: Date, w: { permit: string; street: string }): PermitCheck {
  const p = preview(snap, now);
  const steps = stepsOf(snap, now);
  const waiting = steps.find((s) => s.state === "changes") ?? null;
  const reviewer = waiting?.who ? { name: waiting.who, email: waiting.whoEmail } : null;
  const open = steps.filter((s) => s.kind === "inspection" && s.state !== "done").map((s) => s.name.toLowerCase());
  const hi = `Hi, checking on permit ${w.permit} at ${w.street}.`;
  const expiryLine = snap.expires && p.stage !== "expired" ? `The city lists an expiry date of ${day(snap.expires, now)}.` : null;

  let next: string[] = [];
  let message: PermitCheck["message"] = null;
  switch (p.stage) {
    case "changes":
      next = [
        "Ask whoever filed the plans, usually your contractor or designer, whether they have the city's comments and when they'll send the changes back.",
        reviewer ? `The city lists ${reviewer.name}${reviewer.email ? ` (${reviewer.email})` : ""} as the reviewer, if a question is about the review itself.` : "The city's page for the permit shows which review it is and who has it.",
        "Once the changes are in, the city's record shows them as received and the review starts again.",
      ];
      message = { to: "Whoever filed the plans", text: `${hi} The city's record shows the ${waiting!.name.toLowerCase()} waiting on changes since ${day(waiting!.date, now) || "recently"}. Do you have their comments, and when do you expect to send the changes back? Thanks!` };
      break;
    case "review":
      next = ["Nothing is waiting on you. The city has it.", "If a review asks for changes, whoever filed the plans gets the comments. Worth asking them to tell you the same day."];
      message = { to: "Whoever filed the plans", text: `${hi} The city's record shows it still in plan review. If the city asks for any changes, could you let me know the same day? Thanks!` };
      break;
    case "ready":
      next = ["Ask whoever filed it whether the permit fees are paid. That's usually what's left before it's issued.", "Once it's issued, work can go ahead and inspections can be booked."];
      message = { to: "Whoever filed it", text: `${hi} The city's record shows it ready to issue. Are the permit fees paid, and is anything else left before it's issued? Thanks!` };
      break;
    case "issued":
      next = ["Ask your contractor when the first inspection is booked.", ...(expiryLine ? [expiryLine] : [])];
      message = { to: "Your contractor", text: `${hi} The city issued it on ${day(snap.issued, now)}. When is the first inspection booked? Thanks!` };
      break;
    case "inspections":
      next = [open.length ? `Still open on the city's record: ${list(open)}.` : "The city's record lists no other inspections yet.", "Ask your contractor when the final is booked. Until it's marked done, the permit isn't closed.", ...(expiryLine ? [expiryLine] : [])];
      message = { to: "Your contractor", text: `${hi} The city's record shows ${p.headline.split(".")[0].toLowerCase()}. When is the final inspection booked? Thanks!` };
      break;
    case "expired":
      next = ["The contractor who pulled it is the first call to close it out.", "If they're gone, the house page can help you find someone to close it out."];
      message = { to: "The contractor who pulled it", text: `${hi} The city's record shows it expired on ${day(snap.expires, now)} without the final inspection marked done. Can you help close it out? Thanks!` };
      break;
    case "finaled":
      next = ["Keep a copy of the city's record with your house papers. Nothing else to do."];
      break;
    case "cancelled":
      next = ["If you didn't expect this, ask whoever filed it why it was cancelled."];
      break;
  }
  return { ...p, steps, next, message, reviewer, expires: snap.expires };
}

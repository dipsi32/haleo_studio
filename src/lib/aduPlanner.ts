// The ADU planner (premium, coming soon), offered on /find under the
// shortlist when the job is an ADU. Someone weighing an ADU is weighing their
// life: a parent moving closer, a grown kid, rent that covers the mortgage, a
// place to work. Before any builder, they want to know whether it fits, and
// what it would mean for their yard. These are their questions, in their
// words, each with what we'd answer it from. Nothing here promises a number
// we haven't read: the planner is coming, and the card says so.
// Asking "who's it for?" and "which matter most?" tells us what to build first.

export type AduFor = "parent" | "kid" | "rental" | "office";

export const ADU_FOR: { key: AduFor; label: string }[] = [
  { key: "parent", label: "A parent" },
  { key: "kid", label: "A grown kid" },
  { key: "rental", label: "Rental income" },
  { key: "office", label: "Guests or an office" },
];

export type AduQuestion = { key: string; ask: string; from: string };

export const ADU_QUESTIONS: AduQuestion[] = [
  { key: "where", ask: "Where on my lot could it go?", from: "Your lot's lines, San José's setbacks and what's already standing, drawn on your lot." },
  { key: "size", ask: "How big can it be, and how big should it be?", from: "The most the rules allow on your lot, then what fits who'll live there." },
  { key: "type", ask: "Detached, attached, or convert the garage?", from: "What each would take on your lot, side by side." },
  { key: "look", ask: "What would it look like in my backyard?", from: "A picture of it on your lot, in your style. An illustration, not a plan." },
  { key: "cost", ask: "What did ADUs near me cost to build?", from: "The job values on ADU permits filed near you." },
  { key: "time", ask: "How long from permit to move-in?", from: "The city's own dates on ADU permits in your ZIP." },
];

/** What we keep with their email, so the first version answers what they asked. */
export function interestNote(o: { who: AduFor | null; wants: string[]; zip: string; street: string }): string {
  const who = o.who ? ADU_FOR.find((x) => x.key === o.who)?.label ?? o.who : "not said";
  const wants = o.wants.length ? o.wants.join(", ") : "not said";
  return `ADU planner. For: ${who}. Wants: ${wants}. Home: ${o.street.trim()}, ${o.zip.trim()}.`;
}

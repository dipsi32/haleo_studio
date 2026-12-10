// The homepage asks one thing first: "What's the plan?" Each answer gets
// its own words and lands on the house page in the view written for it.
//
//   project → its own conversation (src/components/find/ProjectAsk.tsx), then
//             /find: the three who fit and a quote request (docs/find-flow.md).
//             The house page's project view (for=project) still serves links to it.
//   buy     → the deal view (as=buyer): what to ask before you offer, notes
//             written to the seller's side. Not their home yet: "this home".
//   sell    → the owner view (as=seller): close out the unfinished permits
//             yourself. Never the deal view, whose notes are written to the seller.
//   look    → the owner view: the home's story.
import type { Reader } from "./houseReport";
import { houseUrl } from "./houseLookup";
import type { JobKey } from "./projectCrews";

export type Intent = "project" | "buy" | "sell" | "look";
export const INTENTS: Intent[] = ["project", "buy", "sell", "look"];

export function parseIntent(v: string | null | undefined): Intent | null {
  return INTENTS.includes(v as Intent) ? (v as Intent) : null;
}

/** How the house page reads for each intent. */
export const READER_FOR: Record<Intent, Reader> = { project: "project", buy: "deal", sell: "owner", look: "owner" };

/** Who is reading, on the house page: it decides what leads and how it's worded. */
export type HouseAs = "buyer" | "seller";
export const AS_FOR: Partial<Record<Intent, HouseAs>> = { buy: "buyer", sell: "seller" };

/** Where an address goes, for this intent (and, for a project, the job they picked). */
export function intentDestination(intent: Intent, street: string, zip: string, job?: JobKey | null): string {
  const as = AS_FOR[intent];
  return `${houseUrl(street, zip)}&for=${READER_FOR[intent]}${as ? `&as=${as}` : ""}${intent === "project" && job ? `&job=${job}` : ""}`;
}

export type IntentCopy = {
  /** The back pill on the step, in the homepage's words (the door they tapped), so it always matches what they chose. */
  answer: string;
  /** The card's second line: so they recognise themselves. */
  hint: string;
  headline: string;
  sub: string;
  placeholder: string;
  cta: string;
  /** The sample card's closing line and link, about the example house. */
  sampleLine: string;
  sampleLink: string;
};

export const INTENT_COPY: Record<Intent, IntentCopy> = {
  project: {
    answer: "Back",
    hint: "A kitchen, a roof, an addition, a fix that can't wait",
    headline: "Let's find the three who fit.",
    sub: "Start with your address. We'll show who has done work like yours on homes near you, and what's on your home's own record, before anyone quotes.",
    placeholder: "Your street address",
    cta: "Show me who's built it",
    sampleLine: "3 jobs here never got their final sign-off. Good to know before you pull a new permit.",
    sampleLink: "See who's built near here",
  },
  buy: {
    answer: "Buying a home",
    hint: "Touring this weekend, or close to an offer",
    headline: "Know what's been done before you make an offer.",
    sub: "Send us the address. We'll read what was built, what the city signed off and what was never finished, so you know exactly what you're offering on.",
    placeholder: "Address of the house",
    cta: "Read this house",
    sampleLine: "The 2025 addition was signed off. The 2016 roof never had its final inspection.",
    sampleLink: "See what to ask the seller",
  },
  sell: {
    answer: "Selling a home",
    hint: "Listing soon, or just starting to think",
    headline: "Find the unfinished permits before your buyer does.",
    sub: "We'll spot anything on your home's record that was never closed out, while there's still time to fix it on your terms. And we'll gather every upgrade the city signed off, to show buyers.",
    placeholder: "Your street address",
    cta: "Check my home",
    sampleLine: "3 jobs here never got their final sign-off. Each one usually needs just a final inspection.",
    sampleLink: "See how to close them out",
  },
  look: {
    answer: "Just curious",
    hint: "",
    headline: "Every home has a story. Read yours.",
    sub: "What was built, who built it and what the city signed off, read from San José's records for you.",
    placeholder: "Street address",
    cta: "Read its story",
    sampleLine: "Solar in 2015. An addition in 2025. A roof that never had its final inspection.",
    sampleLink: "Open this home's story",
  },
};

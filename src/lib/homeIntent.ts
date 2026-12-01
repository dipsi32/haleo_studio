// The homepage asks one thing first: "So, what's the plan?" Each answer gets
// its own words and lands on the house page in the view written for it.
//
//   project → the project view, with the job they picked: who has built it
//             near them comes first, then anything on the record that could
//             slow it down.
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
  /** Their answer, in their words: the card on step 1 and the pill on step 2. */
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
    answer: "We're taking on a project",
    hint: "A kitchen, a roof, an addition, a fix that can't wait",
    headline: "Hire contractors with real permits behind them.",
    sub: "Pick the project and tell us your address. We'll show who has pulled permits for that work near you, and check your home's record for anything that could slow it down.",
    placeholder: "Your street address",
    cta: "Show me who's built it",
    sampleLine: "3 jobs here never got their final sign-off. Good to know before you pull a new permit.",
    sampleLink: "See who's built kitchens near here",
  },
  buy: {
    answer: "We're buying a house",
    hint: "Touring this weekend, or close to making an offer",
    headline: "Know what's been done before you make an offer.",
    sub: "Send us the address. We'll read what was built, what the city signed off and what was never finished, so you know exactly what you're offering on.",
    placeholder: "Address of the house",
    cta: "Read this house",
    sampleLine: "The 2025 addition was signed off. The 2016 roof never had its final inspection.",
    sampleLink: "See what to ask the seller",
  },
  sell: {
    answer: "We're getting ready to sell",
    hint: "Listing soon, or just starting to think about it",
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

// The homepage asks one thing first: "So, what's the plan?" Each answer gets
// its own words and lands on the house page in the view written for it.
//
//   project → the project view: what changes your bids, and who's done the
//             job nearby ("Planning a project for this home?" leads).
//   buy     → the deal view: what to raise before closing, notes written to
//             the seller's side. It's not their home yet, so "this home".
//   sell    → the owner view: close out the unfinished permits yourself (the
//             deal view's notes are written to the other side, wrong for a seller).
//   look    → the owner view, for the curious.
import type { Reader } from "./houseReport";
import { houseUrl } from "./houseLookup";

export type Intent = "project" | "buy" | "sell" | "look";
export const INTENTS: Intent[] = ["project", "buy", "sell", "look"];

export function parseIntent(v: string | null | undefined): Intent | null {
  return INTENTS.includes(v as Intent) ? (v as Intent) : null;
}

/** How the house page reads for each intent. */
export const READER_FOR: Record<Intent, Reader> = { project: "project", buy: "deal", sell: "owner", look: "owner" };

/** Where an address goes, for this intent. Buyers are marked so the page says "this home", not "your home". */
export function intentDestination(intent: Intent, street: string, zip: string): string {
  return `${houseUrl(street, zip)}&for=${READER_FOR[intent]}${intent === "buy" ? "&as=buyer" : ""}`;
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
    sub: "Tell us your address. We'll show who's done that kind of work on houses near you, and check your home's record for anything that could slow your project down.",
    placeholder: "Your street address",
    cta: "Show me who's built it",
    sampleLine: "3 jobs here never got their final sign-off. Worth knowing before a new permit.",
    sampleLink: "See the project view",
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
    headline: "Every home has a story. Read any of them.",
    sub: "What was built, who built it and what the city signed off, read from San José's records for you.",
    placeholder: "Street address",
    cta: "Read its story",
    sampleLine: "Solar in 2015. An addition in 2025. A roof that never had its final inspection.",
    sampleLink: "Open this home's story",
  },
};

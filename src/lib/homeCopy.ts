// The homepage's words, in one place, so they can be checked (homeCopy.test.ts).
//
// Haleo reads what a homeowner can't easily read: the city's permit records and
// every bid they get. The voice is personal, and Haleo is the one doing the
// reading, so nobody thinks they're hiring a person. Every line is something
// the software does today (docs/homepage.md, "What's real"). Not here, on
// purpose: comparing several bids side by side (backlogged), "best", "rated",
// a promised saving, and the word "automated".
import type { QuoteTerms } from "../../supabase/functions/_shared/quoteVerdict";

export const HERO = {
  eyebrow: "Hiring a contractor in San José",
  title: "The contractor knows the job.",
  turn: "Now you can too.",
  sub: "Haleo takes apart every bid you get, checks it against the city's records, and writes what to send back. You make every decision.",
  priceLead: "$49 once, for the whole project.",
  priceRest: "Your shortlist is free to see.",
  button: "Start with my project",
  sticky: "$49 once. Your shortlist is free to see.",
  /** Said right under the button: whose side Haleo is on. */
  side: "Contractors can't pay to be on your list, or to change what Haleo tells you.",
};

/**
 * The hero's picture (components/home/HouseSketch.tsx): a made-up house with what the
 * city's records say pinned to it, in order. Each note is something /house shows today:
 * the permit history, and an expired permit that never got its final inspection.
 */
export const HOUSE_SKETCH = {
  label: "Made-up example",
  title: "Your house, as the city knows it",
  notes: [
    { text: "Built in 1958. 14 permits on file.", so: "We went through every one." },
    { text: "The 1987 addition is on the city's record.", so: "Good to know before anyone opens a wall." },
    { text: "2009 bathroom: the permit expired before its final inspection.", so: "Worth closing out." },
    { text: "The kitchen: your next job.", so: "Now you walk into every bid knowing the house." },
  ],
};

/** Step 2's picture: a made-up shortlist. The bid read has its own example (BID_EXAMPLE). */
export const EXAMPLE = {
  label: "Made-up example",
  title: "Your shortlist",
  /** The made-up job all four step pictures share. */
  job: "Kitchen + addition",
  why: "In order of recent, similar work nearby",
  rows: [
    { name: "Contractor A", fact: "Worked on your street · latest permit in October" },
    { name: "Contractor B", fact: "4 kitchen permits in your ZIP" },
    { name: "Contractor C", fact: "3 kitchen permits nearby, the latest this year" },
  ],
};

export const HOW = {
  title: "How it works",
  turn: "From your idea to a signed contract.",
  /** Under the title: the four pictures are one made-up job, so they read as a story. */
  note: "Follow one made-up kitchen, start to finish.",
};

/** Step 1's picture: what "Haleo writes the scope" looks like. Made up, like the rest. */
export const SCOPE_EXAMPLE = {
  label: "Made-up example",
  title: "Your scope",
  from: "From 6 photos and your notes",
  lines: ["Open the kitchen into a new 12 × 16 ft addition", "New cabinets and quartz counters", "Move the sink to an island"],
};

/** How it goes, in four steps. Each one is something Haleo does today. */
export const STEPS = [
  { title: "Tell us the job", line: "Add photos and a few notes. Haleo writes the scope." },
  {
    title: "See who's done it nearby",
    line: "Contractors with recent city permits for jobs like yours, near you.",
  },
  {
    title: "Add every bid you get",
    line: "Haleo takes each one apart: what's missing, what's off, and what to do about each.",
  },
  { title: "Sign with confidence", line: "Haleo drafts your questions. You decide what to send, and who to hire." },
] as const;

/**
 * The picture beside the promise: a made-up quote run through the same verdict code the
 * quote check uses (_shared/quoteVerdict.ts), so the example is exactly what people get.
 */
export const BID_EXAMPLE = {
  label: "Made-up example",
  eyebrow: "Contractor B · Kitchen + addition",
  /** Step 3's card title. */
  title: "Contractor B's bid",
  price: { total: 212350, low: 175000, high: 255000 },
  terms: {
    payments: [
      { label: "Deposit", percent: 0.4, beforeWork: true, atFinal: false },
      { label: "Demolition day", percent: 16.6, beforeWork: true, atFinal: false },
      { label: "Framing", percent: 40, beforeWork: false, atFinal: false },
      { label: "Drywall", percent: 41, beforeWork: false, atFinal: false },
      { label: "Final", percent: 2, beforeWork: false, atFinal: true },
    ],
    excluded: ["finish materials", "structural beams", "electrical panel upgrade", "permit fees", "landscape repair", "appliances"],
    clauses: [
      { quote: "Owner occupancy waives all claims", why: "Moving in ends your right to ask for repairs.", ask: "Could moving in leave my punch list open?" },
      { quote: "Changes billed at cost plus 25%", why: "Every change costs a quarter more, with no price agreed first.", ask: "Could every change be priced in writing first?" },
      { quote: "Owner delays billed at $400 a day", why: "You pay for waiting, with no matching promise from them.", ask: "Could the delay charge go, or apply both ways?" },
    ],
  } satisfies QuoteTerms,
};

/**
 * Why Haleo: the one thing an LLM can't do. ChatGPT or Claude reads the pages you
 * paste; Haleo also reads the public records behind them. Shown, not claimed: the same
 * made-up bid (Contractor B), with what only the records say. (The house's own record is the hero's sketch.) Each is something
 * Haleo shows today: the license board check (docs/license-bond-comp.md), the city record
 * (docs/contractor-city-record.md), the home's permit history, and permit alerts.
 */
export const WHY = {
  title: "Why Haleo",
  /** The friend line below says the difference; this only sets up the picture. */
  turn: "The same made-up bid. Here's what each one finds.",
  llm: {
    who: "ChatGPT or Claude",
    line: "Reads Contractor B's bid.",
    more: "The price, the payments, what's left out. Useful, and that's where it stops.",
  },
  haleo: {
    who: "Haleo",
    line: "Takes the bid apart, then checks the records behind it.",
    finds: [
      { fact: "Contractor B's workers' comp policy ends before your job would start.", source: "State license board" },
      { fact: "2 of their permits expired before the city signed off.", source: "City of San José" },
    ],
    after: "And after you sign, when the city updates your permit, Haleo tells you.",
  },
  friend: "The short version for a friend: ChatGPT reads your quote. Haleo reads your quote, your house, and your contractor's record.",
  note: "Built by a homeowner who lived through a big remodel.",
};

/** The free ways in, for people who arrive holding something. One line, under the promise. */
export const DOORS_LINE = "Already holding something? Start free";

export const PRICE = {
  amount: "$49",
  line: "One fee, from your first idea to the signed contract.",
  includes: [
    "A clear scope from your photos and notes",
    "A shortlist in order of recent, similar work nearby",
    "Every bid you add, taken apart: what's missing, what's off, what to do",
    "Each price set against local cost guides and permits in your ZIP",
    "Questions to ask each contractor, drafted for you",
    "Your home's full permit history and inspection notes, saved as a PDF",
    "Permit alerts whenever the city updates yours",
  ],
  button: "Start with my project",
};

/** In the footer, under everything: what Haleo is and isn't. */
export const DISCLAIMER = "Haleo reads public records. It doesn't rate contractor quality. Permit alerts follow the city's data updates.";

/** The free hook beside the doors: a name from the thread, read against the city's own feeds (docs/contractor-city-record.md). */
export const NAMES_LINE =
  "Got names from a neighborhood thread? See each one's city record: jobs under inspection now, and any permit that expired before the city signed off.";

/** The doubts a careful first-timer has that the page above doesn't already answer. */
export const FAQ = [
  {
    q: "How is all this only $49?",
    a: "Haleo does the digging that used to take evenings: every permit on your home and on theirs, and every page of every bid, in minutes. That's why it's one fee for the project, never a cut of the job.",
  },
  {
    q: "Does Haleo replace my lawyer or contractor?",
    a: "No. Haleo reads public records and the documents you share, and tells you what it found and where it came from. It doesn't rate how well anyone works or give legal advice.",
  },
  {
    q: "What if none of them come out?",
    a: "Then you get your $49 back, without asking.",
  },
] as const;

/** Words that overclaim, sound like an ad, or promise what isn't built. None belong on this page. */
export const NEVER = [
  "automated",
  "best",
  "vetted",
  "rated",
  "top",
  "guarantee",
  "seamless",
  "unlock",
  "peace of mind",
  "game-changer",
  "trusted",
  "we negotiate",
  "line by line",
  "side by side",
  "compare",
];

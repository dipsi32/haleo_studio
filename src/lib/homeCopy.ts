// The homepage's words, in one place, so they can be checked (homeCopy.test.ts).
//
// Haleo reads what a homeowner can't easily read: the city's permit records and
// every bid they get. The voice is personal, and Haleo is the one doing the
// reading, so nobody thinks they're hiring a person. Every line is something
// the software does today (docs/homepage.md, "What's real"). Not here, on
// purpose: comparing several bids side by side (backlogged), "best", "rated",
// a promised saving, and the word "automated".
import type { QuoteTerms } from "../../supabase/functions/_shared/quoteVerdict";

/** What Haleo is, in two words people already know. One place, so a rename is one line. */
export const BRAND = {
  name: "Haleo",
  role: "Permit Sidekick",
  line: "Your permit sidekick in San José",
};

/**
 * The hook: anyone with a home, project or not. Peek free on /house; the price opens the
 * full history with every document (HOME_PRICE, billing.ts). The price lives in the
 * catalog, so these words take it as a parameter rather than repeat a number that could drift.
 */
export const HERO = {
  eyebrow: BRAND.line,
  title: "Every house keeps a diary.",
  turn: (price: string) => `Read yours for ${price}.`,
  sub: "Every permit the city has on your home: what was built, who built it, and what never got its final inspection. In plain words, in about a minute.",
  button: "Read my home's story",
  street: "Your street address",
  zip: "ZIP",
  fine: (price: string) => `Peek for free. ${price} once opens the full history, with every city document.`,
  /** A permission slip, not a pitch: plenty of people will want this without a project. */
  curious: "No project needed. Curious counts.",
  project: "Planning a project?",
  projectLink: "Start with my project",
  sticky: "Read my home's story",
};

/**
 * The hero photo's notes: what the city's records say about a made-up house, pinned to it.
 * Each is something /house shows today: the permit history, and an expired permit that
 * never got its final inspection.
 */
export const HOUSE_NOTES = {
  label: "Made-up example",
  notes: ["Built 1958 · 14 permits on file", "1987 addition: on the record", "2009 bathroom: no final inspection"],
};

/**
 * What Haleo handles, start to finish, as a swimlane: what you do and what Haleo does at
 * each stage. Your lane stays tiny on purpose. Each Haleo cell runs today.
 */
export const LANES = {
  title: "You decide. Haleo does the digging.",
  turn: "From the first \u201cI wonder\u201d to the final sign-off.",
  you: "You",
  haleo: "Haleo",
  stages: [
    { name: "Know your house", you: "Type your address", haleo: "Pulls every permit on file and flags any that never got a final inspection", tag: "home" },
    { name: "Plan the job", you: "Snap a few photos", haleo: "Writes the scope, so every contractor bids on the same job", tag: "project" },
    { name: "Hire right", you: "Pick who to call", haleo: "Finds who's built it nearby, checks license, bond and workers' comp, and takes every bid apart", tag: "project" },
    { name: "While they build", you: "Get on with life", haleo: "Watches your permit and tells you when the city updates it", tag: "project" },
    { name: "Close it out", you: "Book the final", haleo: "Shows what's still open, so the next buyer doesn't find it first", tag: "home" },
  ],
} as const;

/** The things Haleo handles, as picture tiles. Each is a door: the free ways in live here now. */
export const HANDLES = {
  title: "What Haleo handles",
  turn: "Start with whatever you're holding today.",
  tiles: [
    { id: "history", label: "Your home's history", line: "Every permit, inspection and sign-off, in plain words.", img: "/home/papers.jpg", href: "/house" },
    { id: "quote", label: "A quote you're unsure about", line: "Taken apart: what's missing, what's off, what to ask.", img: "/home/bid.jpg", href: "/roast" },
    { id: "names", label: "Names from a neighbor", line: "License, bond and workers' comp, checked with the state.", img: "/home/tools.jpg", href: "/shortlist" },
    { id: "watch", label: "A permit in progress", line: "Haleo tells you when the city moves it.", img: "/home/framing.jpg", href: "/watch" },
    { id: "ground", label: "What's under your street", line: "Fire, flood and earthquake maps for your address.", img: "/home/street.jpg", href: "/house" },
  ],
} as const;

/** The old way, crossed out, beside the Haleo way. Each Haleo line runs today. */
export const OLD_WAY = {
  title: "You won't miss the old way.",
  oldLabel: "The old way",
  newLabel: "With Haleo",
  old: [
    "Asking a 40-reply neighborhood thread who's any good",
    "Pasting a quote into ChatGPT and hoping it knows your house",
    "Hearing about the 2009 permit for the first time in escrow",
  ],
  now: [
    "Three names with recent permits like yours, nearby",
    "Every bid taken apart and checked against the city's records",
    "Your home's history before anyone opens a wall",
  ],
};

/** The new kid, saying so: humble, specific, and on the homeowner's side. */
export const NEW_KID = {
  eyebrow: "Hello, neighbor",
  title: "We're the new kid on the block.",
  turn: "So here's what we promise, in writing.",
  /** On a round sticker: two lines, broken where you'd say it. */
  stamp: "Made in\nSan José",
  promises: [
    { title: "No sponsors.", line: "Contractors can't pay to be on your list, or to change what Haleo tells you." },
    { title: "Receipts, not ratings.", line: "Every fact says where it came from: the city, the state, or the contractor's own words." },
    { title: "One city, done properly.", line: "San José only, for now. We'd rather know one city's records deeply than every city's badly." },
    { title: "Built by a homeowner.", line: "Someone who lived through a big remodel, and wanted this on day one." },
  ],
  ask: "Spot something we got wrong? Tell us.",
  email: "hello@haleo.studio",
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
  /** The founder's headline, where it fits best: the hiring story. */
  eyebrow: "Hiring someone?",
  title: "The contractor knows the job.",
  turn: "Now you can too.",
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

/** The difference in one sentence someone can repeat to a friend. Sits under the old way. */
export const WHY = {
  friend: "The short version for a friend: ChatGPT reads your quote. Haleo reads your quote, your house, and your contractor's record.",
};

/** The small price: a home's history. The amount comes from the catalog (HOME_PRICE). */
export const PRICE_HOME = {
  title: "Your home's history",
  line: "For anyone with a house, and a little curiosity.",
  includes: [
    "Every permit the city has on file, in plain words",
    "What passed inspection, and what never got its final",
    "A link to each of the city's documents",
    "Saved as a PDF, yours to keep",
  ],
  button: "Read my home's story",
};

export const PRICE = {
  title: "Your whole project",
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
    q: "Why is my home's history so cheap?",
    a: "The records are public. What you pay for is the work: Haleo pulls every permit on your home, puts them in order and says what each one means. Peeking is free, so you'll see whether there's anything there before you pay.",
  },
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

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

/** The picture next to the promise: a made-up shortlist. The bid read has its own example (BID_EXAMPLE). */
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
 * Why Haleo, beside the two things people try instead: asking a chatbot, and lead
 * sites. Haleo's column first. Each Haleo cell is something it does today.
 */
export const WHY = {
  title: "Why Haleo",
  turn: "A chatbot sees the page you give it. Haleo sees what's behind it.",
  cols: ["Haleo", "A chatbot", "Lead sites"] as const,
  rows: [
    { label: "Your home's permit history", cells: ["Every permit", "No", "No"] },
    { label: "The contractor's license and city record", cells: ["Both", "No", "Reviews"] },
    { label: "Prices from permits in your ZIP", cells: ["Yes", "A guess", "No"] },
    { label: "Every bid taken apart, with what to send", cells: ["Yes", "If you paste it", "No"] },
    { label: "Keeps watching after you sign", cells: ["Permit alerts", "No", "No"] },
    { label: "Who it works for", cells: ["Only you", "Anyone", "Contractors who pay them"] },
  ],
  friend: "The short version for a friend: a chatbot reads your quote. Haleo knows your house, the contractor, and what jobs like yours cost nearby.",
  note: "Built by a homeowner who lived through a big remodel. No contractor pays to be featured here.",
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

/** The doubts a careful first-timer has, answered plainly. */
export const FAQ = [
  {
    q: "Can't I just ask a chatbot?",
    a: "You can, and it'll read the page. It won't know your home's permits, the contractor's license and city record, or what jobs like yours cost in your ZIP. And it stops when you close the tab. Haleo keeps watching the city after you sign.",
  },
  {
    q: "How is all this only $49?",
    a: "Haleo does the digging that used to take evenings: every permit on your home and on theirs, and every page of every bid, in minutes. That's why it's one fee for the project, never a cut of the job.",
  },
  {
    q: "Do contractors pay to be on my list?",
    a: "No. Nobody pays to be on it. They're there because the city's records show they've done work like yours nearby. Those records show what they've built, not how well, so the bids and the visits still matter.",
  },
  {
    q: "Does Haleo replace my lawyer or contractor?",
    a: "No. Haleo reads public records and the documents you share, and tells you what it found and where it came from. It doesn't rate how well anyone works or give legal advice. You make the final call.",
  },
  {
    q: "What if none of them come out?",
    a: "Then you get your $49 back, without asking.",
  },
  {
    q: "Can I see the shortlist before I pay?",
    a: "Yes. Your three are free to see, and you can call them yourself.",
  },
] as const;

/** The line under everything: where it comes from, and who decides. */
export const TRUST = "Public records, not ads or ratings. Nobody pays to be on your list. You make the final call.";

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

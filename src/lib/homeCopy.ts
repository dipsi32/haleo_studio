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
 * The homepage follows the strategy in docs/homepage.md ("Thirteenth pass"): come for your
 * home's history, stay for the decisions you'll make better. Eight sections, one job each:
 *   1 HERO      curiosity, and the address box
 *   2 REVEALS   what a home's history usually holds
 *   3 BRIEFING  a sample briefing, the way the real one reads
 *   4 HIRE      the same records, turned on whoever you hire: find them, check them, read their bid
 *   5 DECIDE    whatever else you're up to, the door for it
 *   6 NEXT      the price, once they've seen the value
 *   7 FAIR      fair questions, answered straight
 *   8 CLOSE     the address box again
 * The voice: a friend who happens to know permits. Specific, warm, honest about limits.
 * Prices come from the catalog (billing.ts), so lines that name one take it as a parameter.
 */
export const HERO = {
  eyebrow: BRAND.line,
  title: "There's more to your home",
  turn: "than meets the eye.",
  lead: "Type your address. We'll read every permit the city has on your home and tell you what was done, what never got its final inspection, and what's worth a closer look.",
  sub: "",
  bold: "Straight from the city's own records.",
  button: "Explore my home's history",
  street: "Street address",
  zip: "ZIP",
  fine: (price: string) => `Free to look. The full history is ${price}.`,
  sticky: "Explore my home's history",
};

/** 2. What a home's history usually holds: the value, made tangible before they type anything. */
export const REVEALS = {
  title: "Your house has been keeping notes.",
  turn: "Here's what they usually say.",
  items: [
    { id: "done", title: "What was done, and when", line: "The roof, the kitchen, the water heater someone swapped in 2014. With dates, and the city's own words underneath." },
    { id: "open", title: "What never got finished on paper", line: "Permits the city opened and never closed. Worth knowing before you sell, buy or remodel." },
    { id: "who", title: "Who did the work", line: "The contractor named on each permit, so you know who's been inside your walls." },
    { id: "ground", title: "What's under it", line: "Whether the lot sits in a flood, fire or earthquake zone, from the state's maps." },
  ],
};

/**
 * 3. A sample briefing, laid out like the real one on /house: what stands out, what it means,
 * what to do next, then what's on record. A made-up house, labelled as one.
 */
export const BRIEFING = {
  eyebrow: "What you get back",
  title: "Not a pile of permits.",
  turn: "A briefing.",
  line: "The city gives you a filing cabinet. We read it and tell you what matters, in that order.",
  label: "Made-up house, real format",
  address: "1234 Sample Street",
  meta: "City records read just now",
  stand: {
    title: "What stands out",
    headline: "One thing worth a closer look.",
    items: [
      { tone: "done", tag: "All done", line: "2023 kitchen remodel. Final inspection marked done." },
      { tone: "open", tag: "Worth checking", line: "2019 water heater. The permit never got its final inspection." },
    ],
  },
  means: {
    title: "What it means",
    line: "A permit without a final sign-off is worth a question. On its own it doesn't mean the work was bad. It means the record doesn't show the last inspection.",
  },
  next: {
    title: "What to do next",
    items: ["Ask whoever installed it whether the final was ever booked.", "Selling? Close it out before a buyer's inspector asks.", "Not sure who did it? The permit names the contractor."],
  },
  record: {
    title: "What's on record",
    facts: [
      { value: "14", label: "permits" },
      { value: "31", label: "city documents" },
      { value: "1958", label: "oldest record" },
    ],
  },
  badges: { record: "Public record", ours: "Our read" },
};

/**
 * 4. The contractor side. Every permit names who did the work, so the records that tell you
 * about your house also tell you about whoever bids on it. One permit up top, its contractor
 * line lit, then three things Haleo does with that line today: find who's done your job
 * nearby (Discovery), check the names you have (/shortlist, CityRecord), read a bid against
 * the record (/roast: permits_mentioned, the contractor's San José permits, price from permit
 * values). Made-up names, labelled as such.
 */
export const HIRE = {
  eyebrow: "When you're hiring",
  title: "Anyone can collect five stars.",
  turn: "A permit record is harder to fake.",
  line: "Every permit names who did the work. So the records that tell you about your house also tell you about whoever's bidding on it.",
  label: "Made-up names, real format",
  permit: {
    caption: "One permit, the way the city files it",
    number: "Permit 2023-104512",
    rows: [
      { k: "Work", v: "Kitchen remodel" },
      { k: "Address", v: "1234 Sample Street" },
      { k: "Contractor", v: "Juniper Lane Builders", lit: true },
      { k: "Status", v: "Final inspection done, Mar 2024" },
    ],
    note: "The line most people skip. We read it on every permit, and follow it across the city.",
  },
  steps: [
    {
      id: "find",
      title: "Find who's done your job nearby",
      line: "Contractors with recent San José permits for work like yours, close to you. Nobody pays to be on the list.",
      card: {
        head: "Kitchen permits near you",
        rows: [
          { name: "Juniper Lane Builders", n: "9" },
          { name: "Corbett & Sons", n: "6" },
          { name: "Northside Remodel", n: "4" },
        ],
      },
      cta: "Start with my project",
      href: "/?for=project",
    },
    {
      id: "hire",
      title: "Check the names you already have",
      line: "Paste the names from the neighborhood thread. Each one comes back with its city record.",
      card: {
        head: "Juniper Lane Builders",
        rows: [
          { tone: "ok", line: "License active with the state" },
          { tone: "ok", line: "38 permits in San José since 2012" },
          { tone: "plain", line: "2 jobs under inspection right now" },
          { tone: "flag", line: "1 permit expired before its final inspection" },
        ],
        ask: "Worth asking: what happened with the 2019 job on Elm Avenue?",
      },
      cta: "Check my names",
      href: "/shortlist",
    },
    {
      id: "bid",
      title: "Read their bid against the record",
      line: "Drop in the quote. We take it apart, and the permit record is part of how.",
      card: {
        head: "Juniper Lane's bid · $86,400",
        rows: [
          { tone: "ok", line: "Price sits inside what kitchens ran near you, going by permit values in your ZIP" },
          { tone: "flag", line: "Permits aren't mentioned. Ask who pulls them, and whose name goes on them" },
        ],
      },
      cta: "Check a bid",
      href: "/roast",
    },
  ],
  pro: { q: "Are you a contractor?", line: "Know the job before you make the trip.", href: "/pro" },
};

/** 4. What you can find out: the house first, then whoever works on it. */
export const PLACE = {
  title: "What you can find out.",
  turn: "About your house, and about whoever works on it.",
  items: [
    { id: "home", title: "Your house", line: "Every permit on file, what it was for, and whether it got its final inspection." },
    { id: "contractors", title: "The people you hire", line: "Their permits across San José: what they've built near you, what's open now, and what expired before the city signed off." },
    { id: "plain", title: "In words you'd use", line: "\"RS ELEC SVC UPG 200A\" becomes \"Electrical panel upgrade\". The city's own words stay right underneath." },
  ],
};

/** 5. From discovery to decisions: whatever brought them, the door for it. Hiring has its own section (HIRE). */
export const DECIDE = {
  title: "Whatever else you're up to,",
  turn: "we'll help with the next bit.",
  items: [
    { id: "buy", q: "Buying a home?", line: "See what was permitted, and what never got its final inspection, before you make an offer.", href: "/?for=buy" },
    { id: "fix", q: "Fixing or renovating?", line: "Turn your photos into a scope a contractor can price, and see who's done that work nearby.", href: "/?for=project" },
    { id: "curious", q: "Just curious?", line: "Reason enough. Look up your house and keep the briefing.", href: "/house" },
  ],
};

/** 7. Fair questions: trust and limits, answered straight. Prices come in as parameters. */
export const FAIR = {
  title: "Fair questions.",
  items: [
    { q: "Is it really free?", a: (history: string) => `Looking up your home and reading the briefing is free, no sign-up. The full history, every permit and city document in one PDF, is ${history}.` },
    { q: "Where does this come from?", a: () => "The City of San José's permit records and the state's hazard maps. Every fact says where it came from, and when something is our read, we say so." },
    { q: "What if the record is incomplete?", a: () => "It can be. Very old permits, and work done without one, may never show up. When we couldn't read something, we say \"not on record\", never \"fine\"." },
    { q: "Do you rate houses or contractors?", a: () => "No. We show what's on the public record and what we make of it. You make the call." },
    { q: "Can a contractor pay to show up higher?", a: () => "No. No sponsors, no paid placement. Contractors can pay to open a request a homeowner sent them, never to be on your list." },
  ],
};

/** 8. The close, and the one action again. */
export const CLOSE = {
  title: "Come for your home's history.",
  lines: ["Stay for the decisions you'll make better.", "It takes about 20 seconds, and the first look is free."],
  big: "What's your address?",
};

/** Kept for links and tests that still name them; not on the homepage. */
export const STORY = {
  title: REVEALS.title,
  turn: REVEALS.turn,
  asks: [] as string[],
  body: BRIEFING.line,
  close: "",
};

/**
 * The next step, after the decision: the $49 for hiring, then the single pieces for
 * when they're not hiring yet (the founder's pricing mocks). Prices come from the
 * catalog (PRICE.amount, PERMIT_PRICE, HOME_PRICE).
 */
export const NEXT = {
  eyebrow: "The next step",
  title: "And when there's work to do",
  lead: "One price for the whole dig.",
  turn: "Or just the piece you need.",
  card: {
    eyebrow: "Hiring for a project",
    once: "once",
    unit: "all of it",
    unitTurn: "one fee, never a cut of the job",
    line: "Every part of the digging that used to take evenings, done in minutes.",
    items: [
      { title: "A scope, from your photos", line: "Send photos of what you want done, and get back a scope a contractor can actually price." },
      { title: "A pile of names, narrowed", line: "Nextdoor, WhatsApp, the neighbor's cousin: each one looked up, narrowed to the ones worth calling." },
      { title: "The ones who've done it near you", line: "Matched by the permits they've actually pulled, with their contacts, pulled for you." },
      { title: "Every bid, taken apart", line: "What's missing, what's padded, what's off, set against the city's records." },
      { title: "The contract, before you sign", line: "Red flags flagged, and the words to push back with." },
      { title: "A full check on any one of them", line: "License, bond, workers' comp and permit history, in plain words." },
      { title: "Your permit, watched", line: "An email when the city moves it." },
    ],
    button: "Help me hire",
    refund: (amount: string) => `If none of them come out, the ${amount} comes back. Without asking.`,
  },
  pieces: {
    title: "Not hiring yet?",
    turn: "Just the piece you need.",
    items: [
      { id: "permit", title: "Check on a permit you applied for", line: "Where it stands, and what's next.", href: "/permit-check" },
      { id: "history", title: "Your home's full history", line: "Free to look. Every permit on your home, in words you'd use.", href: "/house" },
    ],
  },
  promise: "No sponsors. Contractors can't pay to be on your list.",
};

/**
 * The hero photo's notes: what the city's records say about a made-up house, pinned to it.
 * Each is something /house shows today: the permit history, and an expired permit that
 * never got its final inspection.
 */
export const HOUSE_NOTES = {
  label: "Made-up example",
  notes: ["Built 1958 · 14 permits on file", "2023 kitchen: final inspection done", "2019 water heater: no final inspection"],
};

/**
 * The proof, right under the hero: what a home's history looks like. Three lines, a
 * made-up preview drawn like the real page, and a sample to open. Each line is something
 * /house/history shows today.
 */
export const HISTORY = {
  eyebrow: "What you'll see",
  title: "Your home's story, on one page.",
  turn: "Every permit the city has, newest first, in words you'd use.",
  points: ["What was built, when, and by whom", "What never got its final inspection, and how to close it", "Every city document, in one PDF that's yours"],
  sample: "See a full sample",
  tryIt: "Try it with your address",
  /** The preview card: a made-up home, drawn like the real page (three on screen, the rest in the PDF). */
  preview: {
    label: "Made-up example",
    title: "Your home's history",
    rows: [
      { year: 2023, what: "Kitchen remodel", state: "Final inspection done", done: true },
      { year: 2019, what: "New water heater", state: "No final inspection", done: false },
      { year: 2012, what: "New roof", state: "Final inspection done", done: true },
    ],
    more: "11 more permits, back to 1958, are in your PDF.",
  },
};

/** The old way, crossed out, beside the Haleo way. Each Haleo line runs today. */
export const OLD_WAY = {
  title: "Remodeling used to run on guesswork.",
  oldLabel: "Guessing",
  newLabel: "Knowing",
  old: [
    "Asking a 40-reply neighborhood thread who's any good",
    "Hoping a contractor's reviews are real",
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
    { title: "Every fact shows where it came from.", line: "The city, the state, or the contractor's own words. We don't rate or rank anyone." },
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
  /** The founder's headline, where it fits best: the hiring story, opened from the "when there's work" list. */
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

/** The difference in one sentence someone can repeat to a friend. Sits under the old way. No other product named. */
export const WHY = {
  friend: "The short version for a friend: Haleo reads your house, your quote and your contractor's record, and tells you what it found.",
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
  /** What the history doesn't need: the $49 is only for when there's a job. */
  when: "Only when you have a job to hire for.",
  more: "What's in the $49",
};

/**
 * Everything past the house, as one short list opened only when it's needed: progressive,
 * so the first visit stays about the house. Hiring is the $49; the rest are free and run today.
 */
export const LATER = {
  title: "And when there's work to do",
  turn: "Open the one you need.",
  items: [
    { id: "project", label: "Hiring for a project", tag: "$49", line: "A scope, who's done it nearby, and every bid taken apart.", href: null },
    { id: "quote", label: "A quote you're not sure about", tag: "Free", line: "What's missing, what's off, and what to ask.", href: "/roast" },
    { id: "names", label: "Names from a neighbor", tag: "Free", line: "License, bond and workers' comp, checked with the state.", href: "/shortlist" },
    { id: "watch", label: "A permit in progress", tag: "Free", line: "An email when the city moves it.", href: "/watch" },
  ],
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

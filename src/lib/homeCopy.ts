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
  sub: "Haleo digs through your city's permit records and takes apart every bid you get. It shows you who's done your kind of job nearby, what each bid leaves out, and exactly what to do about it before you sign. You make every decision.",
  priceLead: "$49 once, for the whole project.",
  priceRest: "Your shortlist takes seconds, and it's free to see.",
  button: "Start with my project",
  sticky: "$49 once. Your shortlist is free to see.",
  /** Said right under the button: whose side Haleo is on. */
  side: "Contractors can't pay to be on your list, or to change what Haleo tells you.",
};

/** The picture next to the promise: a made-up shortlist. The bid read has its own example (BID_EXAMPLE). */
export const EXAMPLE = {
  label: "Made-up example",
  title: "Kitchen remodel · 95124",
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
};

/** How it goes, in four steps. Each one is something Haleo does today. */
export const STEPS = [
  { title: "Tell us the job", line: "Add photos and a few notes. Haleo writes the scope, so you only explain it once." },
  {
    title: "See who's done it nearby",
    line: "Contractors who pulled city permits for your kind of job, near you. No weeks of asking around, no going on gut feel.",
  },
  {
    title: "Add every bid you get",
    line: "Haleo takes each one apart: what's missing, terms worth questioning, how the price sits against local cost guides and permit values in your ZIP, and what to do about each.",
  },
  { title: "Sign with confidence", line: "Haleo drafts your questions, ready to send. You decide what to send, and who to hire." },
] as const;

/**
 * The bid check, shown with a made-up quote run through the same verdict code the
 * quote check uses (_shared/quoteVerdict.ts), so the example is exactly what people get.
 */
export const BID_EXAMPLE = {
  title: "A fair price can still cost you thousands.",
  turn: "Price is one question. Haleo also checks what the bid leaves out, when you pay, and what the fine print gives away.",
  free: "Check a quote now, free",
  label: "Made-up example",
  eyebrow: "Contractor B · Kitchen + addition",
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

/** What Haleo checks in every bid. Each box is something the quote check does today. */
export const CHECKS = {
  title: "What Haleo checks",
  turn: "The things a quote never tells you.",
  boxes: [
    { tag: "Price", title: "Against permits near you", line: "The total, set against local cost guides and the values filed on permits in your ZIP." },
    { tag: "Scope", title: "What it leaves out", line: "Every exclusion and every item left to you, listed so you can get each one priced." },
    { tag: "Payments", title: "When money moves", line: "How much is due before work starts, how much waits for the end, and California's deposit limit." },
    { tag: "Contract", title: "Fine print, in plain words", line: "Clauses that waive your claims, mark up changes, or put their delays on you." },
    { tag: "Contractor", title: "Their record", line: "Their state license, and their San José permits, including any that expired before sign-off." },
    { tag: "Next step", title: "What to send", line: "Each finding written as a message to the contractor, ready to copy." },
  ],
};

/**
 * The line a homeowner can repeat to a friend: why this isn't the same as pasting a
 * bid into a chat window. Each point is something Haleo holds today (docs/homepage.md).
 */
export const CHATBOT = {
  title: "Why not just paste it into a chatbot?",
  turn: "A chatbot sees the page you give it. Haleo sees what's behind it.",
  points: [
    { title: "Your home", line: "Every permit the city has on your house, so Haleo knows what the job is walking into." },
    { title: "The contractor", line: "Their state license, and their San José permits: jobs under inspection now, and any that expired before sign-off." },
    { title: "The prices near you", line: "Each bid set against local cost guides and the values filed on permits in your ZIP, not a guess." },
    { title: "After you sign", line: "Haleo keeps watching the city, and tells you when your permit moves. A chat ends when you close the tab." },
  ],
  friend: "The short version for a friend: a chatbot reads your quote. Haleo knows your house, the contractor, and what jobs like yours cost nearby.",
};

/** Why Haleo, beside the two places people look today. Haleo's column comes first. */
export const WHY = {
  title: "Why Haleo",
  turn: "Built by a homeowner who lived through a big remodel.",
  cols: ["Haleo", "Lead sites", "City portal"] as const,
  rows: [
    { label: "Who it works for", cells: ["Only you", "Contractors pay them", "Neutral records"] },
    { label: "Who's done your kind of job nearby", cells: ["From permit records", "Ads and reviews", "One address at a time"] },
    { label: "Takes apart every bid", cells: ["Yes", "No", "No"] },
    { label: "Tells you what to do, and drafts it", cells: ["Yes", "No", "No"] },
    { label: "Your home's permit history and alerts", cells: ["One tap", "No", "Hard to find"] },
  ],
  note: "No contractor pays to be featured here.",
};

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

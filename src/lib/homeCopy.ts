// The homepage's words, in one place, so they can be checked (homeCopy.test.ts).
//
// Haleo reads what a homeowner can't easily read: the city's permit records and
// every bid they get. The voice is personal, and Haleo is the one doing the
// reading, so nobody thinks they're hiring a person. Every line is something
// the software does today (docs/homepage.md, "What's real"). Not here, on
// purpose: comparing several bids side by side (backlogged), "best", "rated",
// a promised saving, and the word "automated".

export const HERO = {
  eyebrow: "Remodeling in San José",
  title: "Hiring a contractor?",
  turn: "Know what every bid really says.",
  sub: "Haleo reads your city's permit records and every bid you get. It shows you who's done your kind of job nearby, what each bid leaves out, and what to ask before you sign. You make every decision.",
  priceLead: "$49 once, for the whole project.",
  priceRest: "Your shortlist takes seconds, and it's free to see.",
  button: "Start with my project",
  sticky: "$49 once. Your shortlist is free to see.",
};

/** The picture next to the promise: a made-up shortlist and one thing a bid left out. */
export const EXAMPLE = {
  label: "Made-up example",
  title: "Kitchen remodel · 95124",
  why: "In order of recent, similar work nearby",
  rows: [
    { name: "Contractor A", fact: "Worked on your street · latest permit in October" },
    { name: "Contractor B", fact: "4 kitchen permits in your ZIP" },
    { name: "Contractor C", fact: "3 kitchen permits nearby, the latest this year" },
  ],
  askTitle: "One thing to ask Contractor B",
  ask: "The bid lists new cabinets but not taking out the old ones. Ask for it in writing before you sign.",
  askSource: "Our read",
};

export const PAIN = {
  title: "A dozen calls. Bids that don't match. A gut feeling.",
  turn: "Haleo reads each bid the moment you add it, so you know what's missing and what to ask.",
};

/** How it goes, in four steps. Each one is something Haleo does today. */
export const STEPS = [
  { tag: "Your job", title: "Describe it once.", line: "Add photos and a few notes. Haleo turns them into one clear scope for contractors to quote against." },
  { tag: "Your shortlist", title: "See who's done it nearby.", line: "Contractors in order of recent, similar work near you, from San José's permit records. Nobody pays to be on it." },
  { tag: "Your bids", title: "Add every bid you get.", line: "Haleo reads each one in minutes: what's missing, a deposit over the legal limit, payment terms worth questioning, and how the price sits against permits nearby." },
  { tag: "Your decision", title: "Push back with confidence.", line: "Haleo drafts the questions, ready to send by text or email. You decide what to send, and who to hire." },
] as const;

export const PRICE = {
  eyebrow: "One project, one fee",
  amount: "$49",
  per: "once",
  line: "From the first idea to the signed contract.",
  includes: [
    "A clear scope from your photos and notes",
    "A shortlist in order of recent, similar work nearby",
    "Every bid you add, read, with what's missing flagged",
    "Questions to ask each contractor, drafted for you",
    "Your home's full permit history and inspection notes, saved as a PDF",
    "Permit alerts whenever the city updates yours",
  ],
  button: "Start my project",
};

/** The free hook beside the doors: a name from the thread, read against the city's own feeds (docs/contractor-city-record.md). */
export const NAMES_LINE =
  "Got names from a neighborhood thread? See each one's city record: jobs under inspection now, and any permit that expired before the city signed off.";

/** The doubts a careful first-timer has, answered plainly. */
export const FAQ = [
  {
    q: "How is all this only $49?",
    a: "Haleo does the reading that used to take evenings: every permit on your home and on theirs, and every page of every bid, in minutes. That's why it's one fee for the project, never a cut of the job.",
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

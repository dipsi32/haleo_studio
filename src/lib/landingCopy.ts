/**
 * Words for the homepage (components/home/Landing.tsx) and the sample black box
 * (pages/SampleBriefing.tsx). Kept here so the honesty rules are tested
 * (landingCopy.test.ts): nothing free, no money-back promises, no claim that
 * contractors never pay us, no em dashes in the $4.99 offer.
 */

export const STORY_PRICE = "$4.99";
/** The regular price, struck through next to the promo. Both are per home: every address looked up is its own. */
export const STORY_LIST_PRICE = "$10.99";
export const STORY_PROMO = "limited-time promo";
export const KIT_PRICE = "$49";
export const PERMIT_CHECK_PRICE = "$19";

export const SAMPLE_PATH = "/sample-briefing";

export const LANDING_HERO = {
  eyebrow: "Your permit pilot · San José",
  titleLead: "Every house has a past. Yours is",
  titleTurn: "on file.",
  sub: "Permits, inspections, fixes and flags: your city's been keeping notes since day one. Your permit pilot reads every page and tells you the story.",
  placeholder: "123 Willow St, San José",
  button: "Read my house",
  terms: `${STORY_PRICE} per home`,
  sample: "see a sample first",
};

export const MARQUEE = [
  "no final inspection on the water heater",
  "the patio nobody pulled a permit for",
  "roof passed in 2011",
  "built 1958 · 14 permits",
  `read the whole thing for ${STORY_PRICE}`,
];

export const HOW = {
  eyebrow: "Your pilot's flight plan",
  title: "Three taps. No hold music.",
  /** Each step carries its own action: the address box, the sample, then what they get. */
  steps: [
    { title: "Type your address.", body: "That's the whole checkout. No sales call, no \"book a demo.\"" },
    { title: `Pay ${STORY_PRICE} per home.`, body: `Usually ${STORY_LIST_PRICE}, now a ${STORY_PROMO}. Cheaper than parking at city hall.`, link: "Peek inside a sample first" },
    { title: "Open your black box.", body: "Every permit, every flag, the whole paper trail, in plain words. Kept in your Haleo account, to open anytime." },
  ],
};

/** The $4.99 offer. No em dashes in here, ever: it must read like a person wrote it. */
export const OFFER = {
  eyebrow: "The whole story",
  title: "Four dollars. Ninety-nine cents.",
  sub: "The full history of the biggest thing you'll ever own, for less than you'd spend parking at city hall.",
  items: [
    { lead: "Every permit on file:", rest: "what was done, when, and by whom" },
    { lead: "What passed, and what failed:", rest: "every inspection the city logged, and how it went" },
    { lead: "What never got a final inspection.", rest: "The one that got skipped" },
    { lead: "Work with no permit at all:", rest: "hello, surprise patio" },
    { lead: "Flags raised once,", rest: "then quietly forgotten" },
    { lead: "A keepsake, kept for you.", rest: "Saved to your Haleo account. Come back to it anytime" },
  ],
  cta: `Get my home's story · ${STORY_PRICE}`,
  aside: `per home, a ${STORY_PROMO}. not a subscription. obviously.`,
  receipt: [
    ["address", "yours"],
    ["permits", "every one"],
    ["inspections", "every result"],
    ["red flags", "all of them"],
    ["plain words", "included"],
    ["your pilot", "standing by"],
    ["subscription", "never"],
    ["regular price", STORY_LIST_PRICE],
    ["limited promo", "−$6.00"],
  ] as const,
  thanks: "thank you, honestly",
};

export const KIT = {
  eyebrow: "Hiring for a project",
  title: "And when there's work to do",
  sub: "One price for the whole dig. Or just the piece you need.",
  label: "The $49 kit",
  tag: `${KIT_PRICE} · once`,
  note: "all of it,",
  noteBold: "one fee, never a cut of the job",
  lede: "Every part of the digging that used to take evenings, done in minutes.",
  items: [
    { title: "A scope, from your photos", body: "Snap the project. We write what it actually is." },
    { title: "A pile of names, narrowed", body: "Too many from Nextdoor and WhatsApp? Narrowed in minutes." },
    { title: "The ones who've done it near you", body: "Real jobs, real permits, your kind of project." },
    { title: "Every bid, taken apart", body: "Checked against the record. Not sure about a quote? Now you'll know what to ask." },
    { title: "The contract, before you sign", body: "Red flags marked, in plain words." },
    { title: "A full check on any one of them", body: "License, bond, workers' comp, the works." },
    { title: "Your permit, watched", body: "Applied for one? We keep an eye on it until it's settled, and tell you when it needs a nudge." },
  ],
  button: "Help me hire",
  sideTitle: "Not hiring yet?",
  side: [
    { title: "Just check on a permit", body: "Applied for one? We'll chase it down.", price: PERMIT_CHECK_PRICE, to: "/permit-check" },
    { title: "Full home history", body: "Everything above, the whole story. Per home.", price: STORY_PRICE, to: "#top" },
  ],
  sponsorsBold: "No sponsors.",
  sponsors: "Contractors can't pay to be on your list, mentioned, or recommended.",
};

export const FAQ = {
  eyebrow: "Fair questions",
  title: "Go on, ask.",
  items: [
    {
      q: "Is this… legal?",
      a: "Completely. Permits and inspections are public records; anyone can read them. Your pilot reads every page, decodes the government-website-from-2009 part, and hands you the story.",
    },
    {
      q: "Can't I just look it up myself?",
      a: `You can. Godspeed. Between the portal, the parcel lookup, and the microfiche, it's a solid Saturday. We charge ${STORY_PRICE} because your Saturday is worth more than that.`,
    },
    {
      q: "Who's paying you? Contractors?",
      a: `For your house's story, you are, ${STORY_PRICE} at a time. Contractors can't pay to appear on your list, be suggested, or get a nicer mention. Nobody sponsors anything here.`,
    },
    {
      q: "What if my house has no records?",
      a: "Then that's the story, and it's worth knowing. A house that's clearly had work done but has nothing on file is a good question to ask before you buy, sell, or renovate.",
    },
    {
      q: "What do you do with my address?",
      a: "We look up the public records for it and build your black box. That's it. We don't sell it, and we won't sign you up for a newsletter you didn't ask for.",
    },
  ],
};

export const CLOSING = {
  eyebrow: "Your pilot is standing by",
  titleLead: "Go on. Ask",
  titleTurn: "your house.",
};

export const FOOT = {
  tag: "your permit pilot · made for homeowners, not for sponsors",
  fine: "Public records, plain words.",
};

export const DOCK = {
  text: "Your house's whole story",
  small: "flown by your permit pilot",
  button: `Get it — ${STORY_PRICE}`,
};

export type SampleRow = {
  year: string;
  title: string;
  body: string;
  flag?: string;
  after?: string;
  status: string;
  ok: boolean;
};

/** A made-up house, so people can see the shape of a black box before they pay. */
export const SAMPLE = {
  tag: "your permit pilot",
  eyebrow: "The black box · a sample",
  street: "123 Willow St",
  sub: "A made-up San José house, so you can see the shape of it. This is what your pilot flies home for your own address: every record, one page, plain words.",
  pills: ["San José, CA", "14 permits", "2 flags"],
  rows: [
    { year: "2023", title: "Kitchen remodel.", body: "Permitted, inspected, passed. Somebody did it right.", status: "passed ✓", ok: true },
    {
      year: "2019",
      title: "Water heater swapped.",
      body: "Permit pulled, but",
      flag: "no final inspection on record.",
      after: "Worth asking whoever put it in.",
      status: "never inspected",
      ok: false,
    },
    { year: "2011", title: "Reroof.", body: "Permitted, inspected, and the city signed off.", status: "passed ✓", ok: true },
    { year: "1996", title: "Panel upgrade.", body: "200 amps, permitted and signed off. The good kind of paperwork.", status: "passed ✓", ok: true },
    {
      year: "1983",
      title: "Patio added.",
      body: "",
      flag: "No permit found.",
      after: "It happens more than you'd think, and it can come up the day you sell.",
      status: "no permit",
      ok: false,
    },
    { year: "1958", title: "Built.", body: "Single-family residence. The first note your house ever got.", status: "on file ✓", ok: true },
  ] satisfies SampleRow[],
  verdict: "The short version: a solid house that kept decent notes, with two things worth asking about.",
  ctaLead: "This one's a sample. Yours is",
  ctaTurn: "real.",
  ctaSub: `Your whole story: ${STORY_PRICE} per home (usually ${STORY_LIST_PRICE}), a ${STORY_PROMO}. A keepsake, kept in your Haleo account to open anytime.`,
  cta: "Read my house",
};

/** Every line a visitor can read on the two pages, for the copy tests. */
export const ALL_LANDING_COPY: string[] = [
  ...Object.values(LANDING_HERO),
  ...MARQUEE,
  HOW.eyebrow, HOW.title, ...HOW.steps.flatMap((s) => [s.title, s.body, s.link ?? ""]),
  OFFER.eyebrow, OFFER.title, OFFER.sub, ...OFFER.items.flatMap((i) => [i.lead, i.rest]), OFFER.cta, OFFER.aside,
  ...OFFER.receipt.flat(), OFFER.thanks,
  KIT.eyebrow, KIT.title, KIT.sub, KIT.label, KIT.tag, KIT.note, KIT.noteBold, KIT.lede,
  ...KIT.items.flatMap((i) => [i.title, i.body]), KIT.button, KIT.sideTitle,
  ...KIT.side.flatMap((s) => [s.title, s.body]), KIT.sponsorsBold, KIT.sponsors,
  FAQ.eyebrow, FAQ.title, ...FAQ.items.flatMap((f) => [f.q, f.a]),
  ...Object.values(CLOSING), ...Object.values(FOOT), ...Object.values(DOCK),
  SAMPLE.eyebrow, SAMPLE.street, SAMPLE.sub, ...SAMPLE.pills,
  ...SAMPLE.rows.flatMap((r) => [r.title, r.body, r.flag ?? "", r.after ?? "", r.status]),
  SAMPLE.verdict, SAMPLE.ctaLead, SAMPLE.ctaTurn, SAMPLE.ctaSub, SAMPLE.cta,
];

/** The $4.99 offer section's own words (the no-em-dash rule applies here). */
export const OFFER_COPY: string[] = [
  OFFER.eyebrow, OFFER.title, OFFER.sub, ...OFFER.items.flatMap((i) => [i.lead, i.rest]), OFFER.cta, OFFER.aside,
  ...OFFER.receipt.flat(), OFFER.thanks,
];

/**
 * One address box on the homepage, two fields on /house: pull a 5-digit ZIP off the end
 * if they typed one, and keep the street (everything before the first comma).
 * "123 Willow St, San José, CA 95125" → { street: "123 Willow St", zip: "95125" }.
 */
export function splitAddress(raw: string): { street: string; zip: string } {
  const text = raw.trim().replace(/\s+/g, " ");
  const zipMatch = text.match(/\b(\d{5})(?:-\d{4})?\s*$/);
  const zip = zipMatch ? zipMatch[1] : "";
  const rest = zipMatch ? text.slice(0, zipMatch.index).trim() : text;
  const street = rest.split(",")[0].trim();
  return { street, zip };
}

/** Where the homepage's address box sends them: the house page, address filled in. */
export function houseLink(raw: string): string {
  const { street, zip } = splitAddress(raw);
  const q = new URLSearchParams();
  if (street) q.set("street", street);
  if (zip) q.set("zip", zip);
  return q.toString() ? `/house?${q}` : "/house";
}

export const SITE_TITLE_SAMPLE = "The black box · 123 Willow St (a sample) · Haleo";

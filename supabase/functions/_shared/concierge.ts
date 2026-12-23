// Stage 1 concierge (docs/concierge.md): "Haleo takes it from here", $49 on /find.
// Haleo texts each contractor the homeowner's brief, sets up visits and follows
// up; the homeowner adds each bid and Haleo takes it apart. Never "we call you",
// never a person: the homeowner hears from Haleo. (Texts go out from the
// reach-out queue, /admin/reach-out, until SMS sending is wired up.) The words live here, once, for the app (/find,
// /admin/reach-out) and the emails sent when a payment lands. Pure: no imports,
// so Deno and Vite both read it. Tested in src/lib/concierge.test.ts.

/** The terms, said the same way everywhere. Change them here. */
export const CONCIERGE = {
  /** Who the homeowner and the contractor hear from. Always Haleo, never a person's name. */
  who: "Haleo",
  /** What we promise about speed. Only promise what you can keep every time. */
  within: "within one business day",
  /** Paid once, up front, through Stripe Checkout (billing kind "project"). */
  price: "$49",
  /** The promise that makes it safe to say yes. Set to "" to drop it everywhere. */
  guarantee: "If none of them comes out to see it, you get your $49 back.",
};

/** What the $49 buys, in the order it happens. One line each, no fine print. */
export const OFFER = [
  { title: "Haleo writes your scope", line: "From your photos and notes, so every contractor quotes the same job." },
  { title: "Haleo texts each contractor", line: `Your brief goes to each one by text ${CONCIERGE.within}, with a one-tap reply. Haleo sets up visits when you're free and follows up with anyone who goes quiet.` },
  { title: "Every bid, taken apart", line: "Add each bid as it lands. Haleo shows what's missing, what's off, and what to send back." },
  { title: "Your home's full history", line: "Every permit and inspection note the city holds on your home, to download." },
  { title: "Haleo watches your permit", line: "Once it's filed, you hear the day the city moves it." },
] as const;

/** The same five things as OFFER, in a few words each, for a glance (the /find choice). */
export const OFFER_SHORT = [
  { key: "scope", label: "Your scope, written" },
  { key: "text", label: "Texted to each contractor" },
  { key: "visits", label: "Visits set up, follow-ups sent" },
  { key: "bids", label: "Every bid taken apart" },
  { key: "history", label: "Your home's full history" },
  { key: "permit", label: "Your permit, watched" },
] as const;

/** Why only here, said honestly: it runs on the city's own records, and San José's are the ones we've read. */
export const ONLY_HERE = "For San José homes only, for now. It runs on the city's own permit records, and San José's are the ones we've read, permit by permit.";

export const STAGES = [
  { key: "to_contact", label: "To contact" },
  { key: "contacted", label: "Contacted" },
  { key: "interested", label: "Interested" },
  { key: "visit_booked", label: "Visit booked" },
  { key: "bid_in", label: "Bid in" },
  { key: "passed", label: "Passed" },
  { key: "no_answer", label: "No answer" },
] as const;
export type Stage = (typeof STAGES)[number]["key"];
export const stageLabel = (s: Stage) => STAGES.find((x) => x.key === s)?.label ?? s;

/** When a visit could happen, if they told us. Optional on /find. */
export const VISIT_TIMES = ["Weekday mornings", "Weekday afternoons", "Weekday evenings", "Weekends"] as const;

const listed = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
const lowerFirst = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
/** "Kitchen remodel" → "a kitchen remodel"; "ADU" stays as written. */
export const aJob = (project: string) => {
  const p = lowerFirst(project.trim() || "a home project");
  return /^(a|an|the|my|some)\s/i.test(p) ? p : `${/^[aeiou]/i.test(p) ? "an" : "a"} ${p}`;
};

export type ScriptInput = {
  project: string;
  /** The street name only ("Willow St"), never the house number. */
  street?: string | null;
  zip?: string | null;
  visitTimes?: string[];
  /** Where they can read the brief and reply (their claim link). */
  link?: string | null;
};

/**
 * The first message to a contractor: who we are, the job, why them, the ask.
 * Never a house number, a name or a phone: those go only to someone who says yes.
 * Never "vetted" or "recommended": they came up from the permit record.
 */
export const contractorScript = (i: ScriptInput): string => {
  const where = i.street ? `near ${i.street} in San José${i.zip ? ` (${i.zip})` : ""}` : `in San José${i.zip ? ` (${i.zip})` : ""}`;
  const lines = [
    `Hi, this is Haleo. A homeowner ${where} is planning ${aJob(i.project)} and is looking for quotes.`,
    "You came up because the city's permit records show you've done work like this nearby.",
    i.visitTimes?.length ? `They're open to a visit on ${listed(i.visitTimes.map((t) => t.toLowerCase()))}.` : "",
    "Would you like to see it? It's free for you.",
    i.link ? `The project details, and a one-tap reply: ${i.link}` : "",
  ];
  return lines.filter(Boolean).join(" ");
};

/** An update for the homeowner, in plain words, from where each contractor stands. */
export const homeownerUpdate = (i: { name?: string | null; project: string; contacts: { name: string; stage: Stage }[] }): string => {
  const by = (s: Stage[]) => i.contacts.filter((c) => s.includes(c.stage)).map((c) => c.name);
  const bids = by(["bid_in"]);
  const booked = by(["visit_booked"]);
  const keen = by(["interested"]);
  const waiting = by(["to_contact", "contacted", "no_answer"]);
  const passed = by(["passed"]);
  const lines = [
    `Hi${i.name ? ` ${i.name}` : ""}, an update from Haleo on your ${lowerFirst(i.project)}.`,
    bids.length ? `Bid in: ${listed(bids)}. Add it to Haleo and it's taken apart for you.` : "",
    booked.length ? `Visit booked: ${listed(booked)}.` : "",
    keen.length ? `Wants to see it: ${listed(keen)}. Haleo will set up a time that suits you.` : "",
    waiting.length ? `Still waiting to hear from ${listed(waiting)}. Haleo will follow up.` : "",
    passed.length ? `${listed(passed)} can't take it on this time.` : "",
  ];
  return lines.filter(Boolean).join(" ");
};

/** "3h", "2 days": how long a request has waited for its first call. */
export const waited = (from: string | Date, now: Date = new Date()): string => {
  const h = Math.max(0, (now.getTime() - new Date(from).getTime()) / 36e5);
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m`;
  if (h < 36) return `${Math.round(h)}h`;
  return `${Math.round(h / 24)} days`;
};

/** The Stage 1 scorecard: checkouts started, paid, and how far each paid request got. */
export const scorecard = (requests: { paid: boolean; stages: Stage[] }[]) => {
  const any = (r: { stages: Stage[] }, s: Stage[]) => r.stages.some((x) => s.includes(x));
  const paid = requests.filter((r) => r.paid);
  return {
    started: requests.length,
    paid: paid.length,
    reached: paid.filter((r) => any(r, ["contacted", "interested", "visit_booked", "bid_in", "passed", "no_answer"])).length,
    visits: paid.filter((r) => any(r, ["visit_booked", "bid_in"])).length,
    bids: paid.filter((r) => any(r, ["bid_in"])).length,
  };
};

// ---- Emails (concierge-notify) ----

export type Email = { subject: string; text: string; html: string };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const shell = (eyebrow: string, lead: string, body: string[], button: { label: string; href: string } | null, foot: string) =>
  `<!doctype html><html><body style="margin:0;background:#fff;font-family:Figtree,-apple-system,Segoe UI,Roboto,sans-serif;color:#222">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 4px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#6a6a6a">${esc(eyebrow)}</p>
<p style="margin:0 0 16px;font-size:22px;font-weight:600;line-height:1.2">${esc(lead)}</p>
${body.map((b) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.45">${esc(b)}</p>`).join("\n")}
${button ? `<p style="margin:20px 0"><a href="${esc(button.href)}" style="display:inline-block;background:#222;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:12px">${esc(button.label)}</a></p>` : ""}
<p style="margin:24px 0 0;padding-top:12px;border-top:1px solid #ebebeb;font-size:12px;line-height:1.4;color:#6a6a6a">${esc(foot)}</p>
</div></body></html>`;

/** To the homeowner, once the payment lands: what happens now, and their home's history. */
export const homeownerEmail = (i: { name?: string | null; project: string; contractors: string[]; history?: string | null }): Email => {
  const lead = "Thank you. Haleo takes it from here.";
  const body = [
    `Hi${i.name ? ` ${i.name}` : ""}, thanks for trusting Haleo with your ${lowerFirst(i.project)}.`,
    `Haleo will text your brief to ${i.contractors.length ? listed(i.contractors) : "each of them"} ${CONCIERGE.within}, and set up visits at times that suit you.`,
    "When a bid comes in, add it to Haleo. It takes each one apart: what's missing, what's off, and what to send back.",
    i.history ? "Your home's full permit history is unlocked. It's one tap below, whenever you want it." : "",
    "Once your permit is filed, Haleo watches it and tells you each time the city moves it.",
    CONCIERGE.guarantee,
    "Questions? Just reply to this email.",
  ].filter(Boolean);
  return {
    subject: `Your ${lowerFirst(i.project)}: Haleo takes it from here`,
    text: [lead, ...body, i.history ?? ""].filter(Boolean).join("\n\n"),
    html: shell("Haleo · your project", lead, body, i.history ? { label: "Open your home's history", href: i.history } : null, "Haleo reads public records to find who fits your job. We don't vet, rate or endorse contractors: you choose."),
  };
};

/** To the team: a new request to work, with the link to the queue. */
export const teamEmail = (i: { project: string; neighborhood: string; contractors: string[]; homeowner?: string | null; queue: string }): Email => {
  const lead = `Paid: ${aJob(i.project)}, ${i.neighborhood}`;
  const body = [`${i.homeowner ? `${i.homeowner} paid` : "A homeowner paid"} ${CONCIERGE.price}. Text ${listed(i.contractors)} from the queue.`, `Promise made: first text ${CONCIERGE.within}.`];
  return {
    subject: lead,
    text: [lead, ...body, i.queue].join("\n\n"),
    html: shell("Haleo · reach-out queue", lead, body, { label: "Open the queue", href: i.queue }, "Sent because you're an admin on Haleo."),
  };
};

// The quote request from the house page: one message, already written from
// what we know (the job, the street, the home's record, their timing), that
// the homeowner sends from their own phone or email to the contractors they
// picked. Replies come straight to them. Haleo never says "sent" for them:
// they send it, so it's true.
import { phoneDigits } from "./shortlist";
import { track } from "./analytics";
import { copyText } from "./copyText";

export type Timing = "asap" | "soon" | "pricing";
export const TIMING: { id: Timing; label: string; line: string }[] = [
  { id: "asap", label: "As soon as possible", line: "I'd like to start as soon as possible." },
  { id: "soon", label: "In the next few months", line: "I'm hoping to start in the next few months." },
  { id: "pricing", label: "Just getting prices", line: "I'm still planning, so I'm getting prices first." },
];

export type RequestInput = {
  /** "Jon R Crase" or a company name. */
  contractorName: string;
  /** "kitchen remodel", "new roof"; null when they haven't said. */
  job: string | null;
  /** "Sample St": the street, never the house number, until they choose to share it. */
  street: string | null;
  zip: string;
  timing: Timing | null;
  note: string;
  /** "3 earlier permits never got a final sign-off (latest: EV charger, 2021)", when they choose to include it. */
  record: string | null;
  /** Their record on Haleo (https://haleo.studio/contractors/<id>): proof the lead came through Haleo, and their way in. */
  profileUrl?: string | null;
  /** Several jobs at once (the home history's job list): one line each, asked for together. */
  list?: string[];
  /** With a list: what else is happening at the house, so they see the size of it. */
  also?: string | null;
};

const firstName = (name: string) => {
  const n = name.trim();
  // A company stays whole ("Hi Aria Build & Construction,"); a person gets their first name.
  return /\b(inc|llc|co|corp|construction|builders?|roofing|electric|plumbing|solar|homes?|remodel\w*|design|group|services?|heat\w*|water|air\w*|hvac|energy|operations|electri\w*|mechanical|enterprises?|company|contract\w*|development|landscap\w*|pools?|windows?|doors?|painting|concrete|tile|floor\w*|cabinet\w*|kitchens?|bath\w*|systems?|power|solutions?)\b/i.test(n) || n.split(/\s+/).length > 3
    ? n
    : n.split(/\s+/)[0];
};

/** "Kitchen remodel" */
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The message, in the homeowner's voice. Its first line says it came through
 * Haleo (that's what a contractor sees in their messages list: proof of where
 * the lead came from). Honest about how: San José's permit records. It ends
 * with their record on Haleo, their way in.
 */
export function requestMessage(i: RequestInput): string {
  const where = i.street ? ` on ${i.street} in San José (${i.zip})` : ` in San José (${i.zip})`;
  const what = i.job ? `a ${i.job}` : "a project";
  const lines = [
    `Quote request via Haleo: ${i.job ? cap(i.job) : "Home project"}${i.street ? `, ${i.street}` : ""}, San José`,
    "",
    `Hi ${firstName(i.contractorName)},`,
    "",
    i.list?.length
      ? `I found you on Haleo. San José's permit records show you've done work like this nearby. I'd like a quote on ${i.list.length === 1 ? "this" : `these ${i.list.length} jobs`} at my home${where}, done together if you can:`
      : `I found you on Haleo. San José's permit records show you've done work like this nearby. I'm planning ${what} at my home${where}.`,
  ];
  if (i.list?.length) lines.push("", ...i.list.map((l) => `• ${l}`));
  if (i.list?.length && i.also) lines.push("", i.also);
  const timing = TIMING.find((t) => t.id === i.timing);
  if (timing) lines.push("", timing.line);
  if (i.note.trim()) lines.push("", i.note.trim());
  if (i.record) lines.push("", recordLine(i.record));
  lines.push("", "If it's a fit, could you send a written, itemized quote, your CSLB license number, and when you could start? Happy to set up a time for you to see the space.", "", "Thanks!");
  if (i.profileUrl) lines.push("", `Your record on Haleo: ${i.profileUrl}`);
  return lines.join("\n");
}

export const requestSubject = (job: string | null, street: string | null) => `Quote request via Haleo: ${job ? cap(job) : "Home project"}${street ? ` on ${street}` : ""}`;

export type Reach = { sms: string | null; mail: string | null };

/** How the homeowner can reach this contractor from their own phone: a text, an email, or neither (then: copy). */
export function reachFor(c: { phone?: string | null; email?: string | null }, body: string, subject: string): Reach {
  const d = c.phone ? phoneDigits(c.phone) : null;
  const email = c.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim()) ? c.email.trim() : null;
  return {
    sms: d ? `sms:+1${d}?&body=${encodeURIComponent(body)}` : null,
    mail: email ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` : null,
  };
}

/** For a partner or family member: who it went to, and how to look them up. */
export function shareSummary(i: { job: string | null; street: string | null; sent: { name: string; url: string }[]; origin: string }): string {
  const lines = [`I asked for quotes${i.job ? ` on our ${i.job}` : ""}${i.street ? ` (${i.street})` : ""}. Picked from San José's permit records with Haleo:`];
  for (const s of i.sent) lines.push(`- ${s.name}: ${s.url}`);
  lines.push("", `Look up any San José home: ${i.origin}/house`);
  return lines.join("\n");
}

// ── Remembering a request on this device, and sharing it ─────────────────

export type Picked = { id: string; name: string };
export type SavedRequest = { job: string | null; sent: Picked[]; at: string };
const KEY = (home: string) => `haleo:quote-request:${home}`;

export function loadRequest(home: string): SavedRequest | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY(home)) ?? "null");
    return v && Array.isArray(v.sent) ? v : null;
  } catch {
    return null;
  }
}
export function saveRequest(home: string, r: SavedRequest) {
  try {
    localStorage.setItem(KEY(home), JSON.stringify(r));
  } catch {
    /* private mode: the summary just won't persist */
  }
}

/** One tap to share who was asked, for a partner or family member (the share sheet, or a copy). */
export async function shareRequest(job: string | null, street: string | null, sent: Picked[]) {
  const origin = window.location.origin;
  const text = shareSummary({ job, street, sent: sent.map((s) => ({ name: s.name, url: `${origin}/contractors/${s.id}` })), origin });
  track("quote_request_shared", { count: sent.length });
  try {
    if (navigator.share) return void (await navigator.share({ text }));
  } catch {
    return; // they closed the share sheet
  }
  copyText(text);
}

// ── Sending to all of them, one tap each ───────────────────────────────────

export type Via = "sms" | "email" | "copy";
export type NextSend = { person: Picked; via: Via; index: number; total: number };

/**
 * Who's next, and the easiest way to reach them: a text if the city has a
 * phone, else an email, else copy (and find their contact). Null when
 * everyone has it. One at a time, never a group text: these are competitors,
 * and a group thread would show each of them the others' numbers.
 */
export function nextSend(picked: Picked[], sent: Record<string, Via>, contacts: Record<string, { phone?: string | null; email?: string | null }>): NextSend | null {
  const i = picked.findIndex((p) => !sent[p.id]);
  if (i < 0) return null;
  const person = picked[i];
  const r = reachFor(contacts[person.id] ?? {}, "x", "x");
  return { person, via: r.sms ? "sms" : r.mail ? "email" : "copy", index: Object.keys(sent).filter((id) => picked.some((p) => p.id === id)).length + 1, total: picked.length };
}

/** A web search for a contractor's contact, when the city has none on file. */
export const findContactHref = (name: string) => `https://www.google.com/search?q=${encodeURIComponent(`${name} contractor San Jose CA`)}`;

// ── One editable note, sent to each contractor ────────────────────────────

/** "(408) 555-0134", from whatever the license record holds. */
export const prettyPhone = (s?: string | null): string | null => {
  const d = phoneDigits(s);
  return d ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : null;
};

const paras = (s: string) => s.split(/\n{2,}/);
const isGreeting = (p: string) => /^Hi [^\n]+,$/.test(p.trim());
const isBullets = (p: string) => p.trim().split("\n").every((l) => l.trim().startsWith("• "));
const isAlso = (p: string) => p.trim().startsWith("I'm also lining up");
const isProfile = (p: string) => p.trim().startsWith("Your record on Haleo:");

/**
 * The note they edited, made right for one contractor: their name in the
 * greeting, their part of the job list, and their own record link. Whatever
 * else the homeowner wrote stays exactly as they wrote it.
 */
export function personalize(edited: string, fresh: string): string {
  const f = paras(fresh);
  const greet = f.find(isGreeting);
  const bullets = f.find(isBullets);
  const also = f.find(isAlso) ?? null;
  const profile = f.find(isProfile) ?? null;
  const quoteOn = /I'd like a quote on (this|these \d+ jobs)/;
  const theirs = fresh.match(quoteOn)?.[0];
  let out = paras(edited).map((p) => (greet && isGreeting(p) ? greet : bullets && isBullets(p) && p.trim() ? bullets : theirs ? p.replace(quoteOn, theirs) : p));
  // Their part of the list may or may not have an "also" line; keep it in step.
  const hadAlso = out.findIndex(isAlso);
  if (hadAlso >= 0) out = also ? out.map((p, i) => (i === hadAlso ? also : p)) : out.filter((_, i) => i !== hadAlso);
  else if (also) {
    const b = out.findIndex(isBullets);
    if (b >= 0) out.splice(b + 1, 0, also);
  }
  out = out.filter((p) => !isProfile(p));
  if (profile) out.push(profile);
  return out.join("\n\n");
}

/**
 * Swap one of a set of known lines (a timing line, the record line) in a note
 * they may have edited: drop any of the old ones, put the new one just before
 * the ask. Null removes it.
 */
export function swapLine(note: string, known: string[], line: string | null): string {
  const ps = paras(note).filter((p) => !known.includes(p.trim()));
  if (!line) return ps.join("\n\n");
  const at = ps.findIndex((p) => p.startsWith("If it's a fit") || p.trim() === "Thanks!");
  ps.splice(at < 0 ? ps.length : at, 0, line);
  return ps.join("\n\n");
}

export const recordLine = (record: string) => `Good to know before you quote: ${record}`;

/** The note as they edit it: their record link is added per contractor when it goes out, so it isn't in the editor. */
export const withoutLink = (s: string) => paras(s).filter((p) => !isProfile(p)).join("\n\n");

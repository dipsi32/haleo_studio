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
  /** "Lenora Ave": the street, never the house number, until they choose to share it. */
  street: string | null;
  zip: string;
  timing: Timing | null;
  note: string;
  /** "3 earlier permits never got a final sign-off (latest: EV charger, 2021)", when they choose to include it. */
  record: string | null;
};

const firstName = (name: string) => {
  const n = name.trim();
  // A company stays whole ("Hi Aria Build & Construction,"); a person gets their first name.
  return /\b(inc|llc|co|corp|construction|builders?|roofing|electric|plumbing|solar|homes?|remodel\w*|design|group|services?)\b/i.test(n) || n.split(/\s+/).length > 3
    ? n
    : n.split(/\s+/)[0];
};

/** The message, in the homeowner's voice. Honest about how we found them: the city's permit records. */
export function requestMessage(i: RequestInput): string {
  const where = i.street ? ` on ${i.street} in San José (${i.zip})` : ` in San José (${i.zip})`;
  const what = i.job ? `a ${i.job}` : "a project";
  const lines = [
    `Hi ${firstName(i.contractorName)},`,
    "",
    `I'm planning ${what} at my home${where}. I saw on San José's permit records that you've done work like this nearby, so I'm reaching out.`,
  ];
  const timing = TIMING.find((t) => t.id === i.timing);
  if (timing) lines.push("", timing.line);
  if (i.note.trim()) lines.push("", i.note.trim());
  if (i.record) lines.push("", `Good to know before you quote: ${i.record}`);
  lines.push("", "If it's a fit, could you send a written, itemized quote, your CSLB license number, and when you could start? Happy to set up a time for you to see the space.", "", "Thanks!");
  return lines.join("\n");
}

export const requestSubject = (job: string | null, street: string | null) =>
  `Quote request: ${job ? job.charAt(0).toUpperCase() + job.slice(1) : "home project"}${street ? ` on ${street}` : ""}`;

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

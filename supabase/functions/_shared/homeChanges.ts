// What changed in the city's file on a home since its owner last looked
// (docs/home-history-updates.md). Pure, so the history page, the weekly
// check (send-home-changes) and the tests all read changes the same way.
//
// We keep only a few facts per permit: enough to say "the 2016 reroof got its
// final sign-off", never a copy of the record. The record itself is always
// read fresh from the city.
import { emailShell, escHtml, type Email } from "./blockDigest.ts";

/** One permit, as remembered: the city's number, its plain name, the city's status words, the sign-off date, how many documents. */
export type SnapPermit = {
  permit: string;
  what: string;
  status: string | null;
  finaled: string | null;
  docs: number;
  /** When it was filed (applied, else issued): tells a new filing from one we hadn't shown before. */
  filed?: string | null;
};

/** Anything shaped like the city-record function's permits (src/lib/cityRecord.ts CityPermit). */
type CityLike = {
  permit: string;
  what: string;
  status: string | null;
  finaled: string | null;
  docs?: unknown[] | null;
  applied?: string | null;
  issued?: string | null;
};

export const snapshotOf = (permits: CityLike[]): SnapPermit[] =>
  permits
    .filter((p) => p?.permit)
    .map((p) => ({
      permit: p.permit,
      what: p.what,
      status: p.status ?? null,
      finaled: p.finaled ?? null,
      docs: p.docs?.length ?? 0,
      filed: p.applied ?? p.issued ?? null,
    }));

export type HomeChange =
  // `earlier`: filed before they last looked, so not news from the city: a permit we hadn't shown
  // them before (we read more of the city's file now). The page says so; the email leaves it out.
  | {
      kind: "new";
      permit: string;
      what: string;
      status: string | null;
      filed?: string | null;
      earlier?: boolean;
    }
  | { kind: "final"; permit: string; what: string; date: string }
  | {
      kind: "status";
      permit: string;
      what: string;
      was: string | null;
      now: string | null;
    }
  | { kind: "docs"; permit: string; what: string; added: number };

/** Newest first, the way the city lists them; sign-offs lead because they're the news people wait for. */
const ORDER: Record<HomeChange["kind"], number> = {
  final: 0,
  new: 1,
  status: 2,
  docs: 3,
};

export function changesSince(
  before: SnapPermit[],
  now: SnapPermit[],
  seenAt?: string | null,
): HomeChange[] {
  const seenDay = seenAt ? seenAt.slice(0, 10) : null;
  const was = new Map(before.map((p) => [p.permit, p]));
  const out: HomeChange[] = [];
  for (const p of now) {
    const b = was.get(p.permit);
    if (!b) {
      out.push({
        kind: "new",
        permit: p.permit,
        what: p.what,
        status: p.status,
        filed: p.filed ?? null,
        earlier: !!(seenDay && p.filed && p.filed < seenDay),
      });
      continue;
    }
    if (p.finaled && !b.finaled)
      out.push({
        kind: "final",
        permit: p.permit,
        what: p.what,
        date: p.finaled,
      });
    else if ((p.status ?? "") !== (b.status ?? ""))
      out.push({
        kind: "status",
        permit: p.permit,
        what: p.what,
        was: b.status,
        now: p.status,
      });
    if (p.docs > b.docs)
      out.push({
        kind: "docs",
        permit: p.permit,
        what: p.what,
        added: p.docs - b.docs,
      });
  }
  return out.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
}

/** One key per change, so the weekly email never tells them the same thing twice. */
export const changeKey = (c: HomeChange) =>
  c.kind === "new"
    ? `new:${c.permit}`
    : c.kind === "final"
      ? `final:${c.permit}:${c.date}`
      : c.kind === "status"
        ? `status:${c.permit}:${c.now ?? ""}`
        : `docs:${c.permit}:${c.added}`;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
/** "Mar 3, 2026", from an ISO date; no time zones involved. */
export const shortDate = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : iso;
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The change in plain words. Status words are the city's own, quoted, never interpreted. */
export function changeText(c: HomeChange): string {
  const what = cap(c.what);
  switch (c.kind) {
    case "final":
      return `${what}: the city gave it its final sign-off on ${shortDate(c.date)}.`;
    case "new":
      if (c.earlier)
        return `Now in your history: ${c.what.charAt(0).toLowerCase() + c.what.slice(1)}${c.filed ? `, filed ${shortDate(c.filed)}` : ""}.`;
      return `A new permit is on file: ${c.what.charAt(0).toLowerCase() + c.what.slice(1)}${c.status ? ` (the city lists it as “${c.status}”)` : ""}.`;
    case "status":
      return `${what}: the city now lists it as “${c.now ?? "no status"}”${c.was ? `, where before it said “${c.was}”` : ""}.`;
    case "docs":
      return `${what}: ${c.added === 1 ? "a new document" : `${c.added} new documents`} in the city's file.`;
  }
}

/** The heading over the changes on the page: "Since you last looked, on Mar 3" or the quiet version. */
export const sinceLine = (seenAt: string, n: number) =>
  n
    ? `Since you last looked, on ${shortDate(seenAt)}`
    : `Nothing new in the city's file since you last looked, on ${shortDate(seenAt)}.`;

/** The weekly email: only what changed, the street in the subject, one button back to the history. */
export function changesEmail(o: {
  street: string;
  changes: HomeChange[];
  page: string;
  stop: string;
}): Email {
  const n = o.changes.length;
  const lead =
    n === 1
      ? `Something changed in the city's file on ${o.street}.`
      : `${n} things changed in the city's file on ${o.street}.`;
  const lines = o.changes.map(changeText);
  const sections = [{ title: "What the city's records show now", lines }];
  const button = { label: "See the whole history", href: o.page };
  const foot = `You bought this home's history on Haleo, so we check the City of San José's permit records for it once a week and write only when something changes. Haleo reads public records; it doesn't vet, endorse or rate anyone. <a href="${escHtml(o.stop)}" style="color:#6f675a">Stop these emails</a>.`;
  return {
    subject:
      n === 1 && o.changes[0].kind === "final"
        ? `${o.street}: a permit got its final sign-off`
        : `${o.street}: the city's file changed`,
    text: [
      lead,
      "",
      ...lines.map((l) => `- ${l}`),
      "",
      `${button.label}: ${button.href}`,
      "",
      `Stop these emails: ${o.stop}`,
    ].join("\n"),
    html: emailShell("Your home's history", lead, sections, button, foot),
  };
}

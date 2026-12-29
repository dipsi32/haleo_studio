// Around the Block by email: the morning note (docs/around-the-block.md).
// Pure: what's new since the last note, and the emails themselves. Shared by
// the block-subscribe and send-block-digest functions and the app's tests.
import { money, streetKey, type BlockItem, type NewsItem } from "./blockFeed.ts";

export type Email = { subject: string; text: string; html: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** One key per thing we could tell them about, so nothing is sent twice. */
export const itemKey = (i: BlockItem) => `i:${i.permit}:${i.stage}`;
export const newsKey = (n: NewsItem) => `n:${n.kind}:${n.address ?? n.title}:${n.date ?? ""}`;
export const keysOf = (items: BlockItem[], news: NewsItem[]) => [...news.map(newsKey), ...items.map(itemKey)];

export type Digest = { news: NewsItem[]; street: BlockItem[]; zip: BlockItem[] };

/** What they haven't heard yet: news first, then their street, then the rest of the ZIP (newest first, a handful). */
export function whatsNew(seen: string[], items: BlockItem[], news: NewsItem[], street: string | null, take = 5): Digest {
  const old = new Set(seen);
  const fresh = items.filter((i) => !old.has(itemKey(i)));
  const mine = street ? streetKey(street) : null;
  const onStreet = mine ? fresh.filter((i) => i.streetKey === mine) : [];
  return {
    news: news.filter((n) => !old.has(newsKey(n))),
    street: onStreet,
    zip: fresh.filter((i) => !onStreet.includes(i)).slice(0, take),
  };
}

export const isEmpty = (d: Digest) => !d.news.length && !d.street.length && !d.zip.length;

const where = (street: string | null, zip: string) => (street ? street.replace(/^\d+[A-Za-z]?\s+/, "") : zip);

export const newsText = (n: NewsItem) => (n.kind === "big" ? `${n.title} at ${n.address}: ${money(n.value ?? 0)} in permits` : n.title);
const itemText = (i: BlockItem) => `${i.address}: ${i.label.toLowerCase()}${i.stage === "inspecting" ? " (being inspected)" : ""}`;

/** The email frame, in the app's voice and look: the wordmark, one headline, plain lines. */
const shell = (eyebrow: string, lead: string, sections: { title: string; lines: string[] }[], button: { label: string; href: string }, foot: string) =>
  `<!doctype html><html><body style="margin:0;background:#fbf8f2;font-family:Figtree,-apple-system,Segoe UI,Roboto,sans-serif;color:#26211a">
<div style="max-width:520px;margin:0 auto;padding:28px 20px">
<p style="margin:0 0 18px;font-family:Fraunces,Georgia,serif;font-weight:600;font-size:24px;letter-spacing:-0.02em;line-height:1">haleo<span style="color:#b45309">.</span></p>
<p style="margin:0 0 4px;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#b45309">${esc(eyebrow)}</p>
<p style="margin:0 0 18px;font-family:Fraunces,Georgia,serif;font-size:24px;font-weight:550;line-height:1.2">${esc(lead)}</p>
${sections
  .filter((s) => s.lines.length)
  .map(
    (s) =>
      `<div style="background:#fffdf7;border:1px solid #e9e2d2;border-radius:16px;padding:14px 16px;margin:0 0 12px"><p style="margin:0 0 8px;font-weight:600;font-size:15px">${esc(s.title)}</p>${s.lines
        .map((l) => `<p style="margin:0 0 6px;font-size:15px;line-height:1.45;color:#26211a">${esc(l)}</p>`)
        .join("")}</div>`,
  )
  .join("\n")}
<p style="margin:20px 0"><a href="${esc(button.href)}" style="display:inline-block;background:#26211a;color:#fff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:999px">${esc(button.label)}</a></p>
<p style="margin:24px 0 0;padding-top:12px;border-top:1px solid #e9e2d2;font-size:12px;line-height:1.5;color:#6f675a">${foot}</p>
</div></body></html>`;

const textOf = (lead: string, sections: { title: string; lines: string[] }[], button: { label: string; href: string }, stop: string) =>
  [lead, "", ...sections.filter((s) => s.lines.length).flatMap((s) => [s.title, ...s.lines.map((l) => `- ${l}`), ""]), `${button.label}: ${button.href}`, "", `Stop these emails: ${stop}`].join("\n");

const FOOT = (stop: string) =>
  `From the City of San José's planning and building records. Haleo reads public records; it doesn't vet, endorse or rate anyone. We only write when something's new. <a href="${esc(stop)}" style="color:#6f675a">Stop these emails</a>.`;

/** The first email: today's talk of the ZIP, and one tap to confirm (members are set at once). */
export function confirmEmail(o: { street: string | null; zip: string; news: NewsItem[]; confirm: string | null; page: string; stop: string }): Email {
  const w = where(o.street, o.zip);
  const lead = o.confirm ? `One tap and ${w}'s news comes to you.` : `You're set: ${w}'s news, when there's news.`;
  const sections = [{ title: `The talk of ${o.zip} today`, lines: o.news.slice(0, 3).map(newsText) }];
  const button = o.confirm ? { label: "Yes, send me the news", href: o.confirm } : { label: `See ${w}`, href: o.page };
  return {
    subject: o.confirm ? `Confirm: the news around ${w}` : `The news around ${w}, by email`,
    text: textOf(lead, sections, button, o.stop),
    html: shell("Around the Block", lead, sections, button, FOOT(o.stop)),
  };
}

/** The morning note: only what's new. */
export function digestEmail(o: { street: string | null; zip: string; digest: Digest; page: string; stop: string }): Email {
  const w = where(o.street, o.zip);
  const d = o.digest;
  const first = d.news[0] ? newsText(d.news[0]) : d.street[0] ? `New on ${w}: ${d.street[0].label.toLowerCase()} at ${d.street[0].address}` : `${d.zip.length} new permit${d.zip.length === 1 ? "" : "s"} in ${o.zip}`;
  const sections = [
    { title: `The talk of ${o.zip}`, lines: d.news.map(newsText) },
    { title: `On ${w}`, lines: d.street.map(itemText) },
    { title: `New in ${o.zip}`, lines: d.zip.map(itemText) },
  ];
  const button = { label: `See everything around ${w}`, href: o.page };
  return {
    subject: first.length > 70 ? `${first.slice(0, 67)}…` : first,
    text: textOf(first, sections, button, o.stop),
    html: shell(`Around ${w}`, first, sections, button, FOOT(o.stop)),
  };
}

/** The same frame for Haleo's other emails (homeChanges.ts). */
export { esc as escHtml, shell as emailShell };

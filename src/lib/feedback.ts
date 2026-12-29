// Thumbs up or down at the moments people finish something, then a short survey in a
// small popup (components/feedback/ThumbsFeedback.tsx). Saved through leave_feedback
// (migration 20261224140000_app_feedback.sql); read on /admin/feedback. Docs: docs/feedback.md.

export type Vote = "up" | "down";

/** Where in the product a thumb lives. Add a spot here before using it. */
export const SPOTS = {
  find_self: "Find: reach them yourself",
  house_history: "Home history",
  block: "Around the Block",
  realtor_sent: "Realtor: gift sent",
  house_paywall: "Home history: looked, didn't buy",
  history_checkout_left: "Home history: backed out of paying",
} as const;
export type Spot = keyof typeof SPOTS;

export const SURVEY: Record<Vote, { title: string; ask: string; reasons: string[]; more: string }> = {
  up: {
    title: "Glad that helped.",
    ask: "What worked for you?",
    reasons: ["Easy to follow", "Learned something new", "Saved me time", "Felt honest", "I'd tell a neighbor"],
    more: "What would make it even better?",
  },
  down: {
    title: "Thanks for being straight with us.",
    ask: "What got in the way?",
    reasons: ["Confusing", "Missing what I needed", "Didn't trust it", "Too slow", "Something broke"],
    more: "What were you hoping for?",
  },
};

export const looksLikeEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

/** A fresh id for one answer (the thumb and its survey share it). */
export const newFeedbackId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

export type FeedbackRow = { id: string; spot: string; vote: Vote; reasons: string[]; comment: string | null; email: string | null; path: string | null; created_at: string };

/** For /admin/feedback: per spot, how many, and the share that were thumbs up. */
export function summarize(rows: FeedbackRow[]): { spot: string; label: string; total: number; up: number; pct: number; top: string[] }[] {
  const by = new Map<string, FeedbackRow[]>();
  for (const r of rows) by.set(r.spot, [...(by.get(r.spot) ?? []), r]);
  return [...by.entries()]
    .map(([spot, rs]) => {
      const up = rs.filter((r) => r.vote === "up").length;
      const counts = new Map<string, number>();
      for (const r of rs) for (const x of r.reasons) counts.set(x, (counts.get(x) ?? 0) + 1);
      const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([x, n]) => `${x} (${n})`);
      return { spot, label: SPOTS[spot as Spot] ?? spot, total: rs.length, up, pct: Math.round((up / rs.length) * 100), top };
    })
    .sort((a, b) => b.total - a.total);
}

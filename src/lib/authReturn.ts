// Coming back from Google: where to send people, and what to say when it
// didn't work. Google sign-in always comes back through the sign-in page
// (/login or /pro/login) with ?next=, so a failure lands somewhere that can
// explain it, instead of a protected page that silently bounces them.
// Pure; tested in authReturn.test.ts.
import type { User } from "@supabase/supabase-js";

/** A real account, not the guest session made to send a brief without signing up. */
export const isMember = (user: Pick<User, "is_anonymous"> | null | undefined): boolean => !!user && !user.is_anonymous;

/** Only paths on this site: never an outside address smuggled in through ?next=. */
export const safeNext = (next: string | null | undefined, fallback: string): string =>
  next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;

/** Where Google should send them back: the sign-in page, carrying where they were headed. */
export const oauthReturn = (origin: string, page: "/login" | "/pro/login", next: string): string =>
  `${origin}${page}?${new URLSearchParams({ next }).toString()}`;

/** The error Supabase or Google put on the return address, in plain words. Null when there is none. */
export const oauthError = (search: string, hash: string): string | null => {
  const q = new URLSearchParams(search.replace(/^\?/, ""));
  const h = new URLSearchParams(hash.replace(/^#/, ""));
  const code = h.get("error") || q.get("error");
  const desc = h.get("error_description") || q.get("error_description");
  // /pro/login?error=not_contractor is ours, handled on that page.
  if (!code || code === "not_contractor") return null;
  if (code === "access_denied" && !/verif|blocked|test/i.test(desc ?? "")) return "Google sign-in was cancelled. Try again, or use your email below.";
  const said = (desc ?? "").replace(/\+/g, " ").trim();
  return `Google couldn't sign you in${said ? ` ("${said}")` : ""}. Try again, or use your email below. If it keeps happening, write to hello@haleo.studio and we'll sort it out.`;
};

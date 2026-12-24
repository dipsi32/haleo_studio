// Around the Block's email pieces: "send me the news" (the step after the
// address, and a card on the feed), the confirm and stop links from the
// emails, and the one local-business spot. docs/around-the-block.md
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Mail, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { track } from "@/lib/analytics";
import { blockUrl } from "@/lib/blockFeed";
import Wordmark from "@/components/Wordmark";

const JOINED = "haleo.block.joined";
/** The ZIPs this phone already asked for. */
export const joinedZips = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(JOINED) ?? "[]");
    return Array.isArray(v) ? v.filter((z) => typeof z === "string") : [];
  } catch {
    return [];
  }
};
const markJoined = (zip: string) => {
  try {
    localStorage.setItem(JOINED, JSON.stringify([...new Set([...joinedZips(), zip])]));
  } catch {
    /* private window */
  }
};

const looksLikeEmail = (s: string) => /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(s.trim());
const plainStreet = (s: string) => s.replace(/^\d+[A-Za-z]?\s+/, "");

export type JoinResult = "confirm" | "set";

/** The email box. On success it says what happens next, in one line. */
export function JoinForm({ zip, street, source, cta = "Send me the news", onDone }: { zip: string; street: string; source: "ask" | "feed" | "share"; cta?: string; onDone?: (r: JoinResult) => void }) {
  const { user } = useAuth();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "error" | JoinResult>("idle");
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (user?.email && !user.is_anonymous) setEmail((e) => e || user.email!);
  }, [user]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!looksLikeEmail(email)) return setError("That email doesn't look right. Mind checking it?");
    setState("sending");
    setError(null);
    const { data, error: err } = await supabase.functions
      .invoke("block-subscribe", { body: { action: "subscribe", email: email.trim(), zip, street: plainStreet(street), source } })
      .catch((x) => ({ data: null, error: x }));
    if (err || !data?.ok) {
      setState("error");
      setError(data?.error === "email_off" ? "Email isn't switched on here yet. Try again soon." : "That didn't go through. Try again in a minute?");
      return;
    }
    const r: JoinResult = data.confirmed ? "set" : "confirm";
    markJoined(zip);
    setState(r);
    track("block_subscribed", { zip, source, confirmed: !!data.confirmed, has_street: !!street });
    onDone?.(r);
  };

  if (state === "confirm" || state === "set")
    return (
      <p className="blk-join-done" role="status">
        <Check className="h-4 w-4" aria-hidden />
        {state === "confirm" ? `Check ${email.trim()}: one tap in that email and you're in.` : "You're in. The next note comes when there's news."}
      </p>
    );

  return (
    <form className="blk-join-form" noValidate onSubmit={submit}>
      <input
        type="email"
        inputMode="email"
        autoComplete="email"
        enterKeyHint="send"
        placeholder="you@email.com"
        aria-label="Your email"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setError(null);
        }}
      />
      <button className="btn" type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : cta} <span className="arr">→</span>
      </button>
      {error && <p className="nudge-line">{error}</p>}
    </form>
  );
}

/** On the feed: for anyone who hasn't asked yet, including a friend who opened a shared link. */
export function JoinCard({ zip, street, from }: { zip: string; street: string; from: string | null }) {
  const [hidden] = useState(() => joinedZips().includes(zip));
  if (hidden) return null;
  const where = plainStreet(street) || zip;
  return (
    <section className="blk-join" aria-label="Get the news by email">
      <span className="blk-news-ico" aria-hidden>
        <Mail className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2>The news around {where}, every morning</h2>
        <p className="blk-join-sub">Free. One short email, only when something's new. Stop with one tap.</p>
        <JoinForm zip={zip} street={street} source={from === "share" ? "share" : "feed"} />
      </div>
    </section>
  );
}

type Sponsor = { id: string; name: string; line: string; url: string };
const db = supabase as unknown as {
  from: (t: string) => { select: (c: string) => { eq: (k: string, v: string) => { limit: (n: number) => Promise<{ data: Sponsor[] | null }> } } };
};

/** One local business per ZIP, always labelled. Then a quiet line for the next one. */
export function LocalSpot({ zip }: { zip: string }) {
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  useEffect(() => {
    let alive = true;
    db.from("block_sponsors")
      .select("id, name, line, url")
      .eq("zip", zip)
      .limit(1)
      .then(({ data }) => alive && setSponsor(data?.[0] ?? null))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [zip]);
  const ask = `mailto:hello@haleo.studio?${new URLSearchParams({ subject: `Around the Block, ${zip}` }).toString().replace(/\+/g, "%20")}`;
  return (
    <section className="blk-local" aria-label={`Local in ${zip}`}>
      {sponsor && (
        <a
          className="blk-sponsor"
          href={sponsor.url}
          target="_blank"
          rel="noopener sponsored"
          onClick={() => track("block_sponsor_clicked", { zip, sponsor: sponsor.id })}
        >
          <span className="blk-sponsor-tag">Sponsored</span>
          <span className="blk-sponsor-name">{sponsor.name}</span>
          <span className="blk-sponsor-line">{sponsor.line}</span>
          <span className="blk-sponsor-go">Visit →</span>
        </a>
      )}
      <a className="blk-advertise" href={ask} onClick={() => track("block_advertise_clicked", { zip, has_sponsor: !!sponsor })}>
        Run a local business in {zip}? Be the one neighbors see here →
      </a>
    </section>
  );
}

/** /block?confirm=… or ?stop=…, from the emails. */
export function BlockEmailLink({ action, token }: { action: "confirm" | "stop"; token: string }) {
  const [res, setRes] = useState<{ state: string; street: string | null; zip: string } | "failed" | null>(null);
  useEffect(() => {
    supabase.functions
      .invoke("block-subscribe", { body: { action, token } })
      .then(({ data }) => {
        if (!data?.ok) return setRes("failed");
        setRes({ state: data.state, street: data.street ?? null, zip: data.zip });
        if (data.zip) markJoined(data.zip);
        track(action === "confirm" ? "block_confirmed" : "block_stopped", { zip: data.zip });
      })
      .catch(() => setRes("failed"));
  }, [action, token]);
  const where = res && res !== "failed" ? res.street || res.zip : "";
  return (
    <div className="hl">
      <header className="mini-head">
        <div className="mini-in">
          <Wordmark />
          <p className="mini-tag">around the block</p>
        </div>
      </header>
      <main className="house-wrap">
        <div className="house-ask">
          {!res ? (
            <h1>One moment…</h1>
          ) : res === "failed" ? (
            <>
              <h1>
                That link <em>didn't work.</em>
              </h1>
              <p className="hero-sub">It may be old. Write to hello@haleo.studio and we'll sort it out.</p>
            </>
          ) : res.state === "subscribed" ? (
            <>
              <h1>
                You're in. <em>See you when there's news.</em>
              </h1>
              <p className="hero-sub">We'll email you about {where} only when something's new: what's proposed, the big jobs, your street.</p>
            </>
          ) : (
            <>
              <h1>
                Stopped. <em>No more emails.</em>
              </h1>
              <p className="hero-sub">You can still look in on {where} any time.</p>
            </>
          )}
          {res && res !== "failed" && (
            <Link className="btn" to={blockUrl(res.street ?? "", res.zip)}>
              See {where} <span className="arr">→</span>
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}

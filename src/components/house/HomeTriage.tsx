/**
 * The home history, read for the person: what matters right now, why they're here
 * (four one-tap reasons that reorder the page and rewrite the next step), then the
 * zones in that order: worth a look, what's installed, signed-off work, older history.
 * Every permit worth a look carries "What do I do?" and, where closing it out is trade
 * work, "We can get this done" (a waitlist). The city's own words stay one tap away.
 * Logic and words: lib/homeTriage.ts. Styles: house/triage.css (inside .hl).
 */
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import {
  INTENTS,
  REASSURE,
  RECENT_FROM,
  easyCloseout,
  permitNote,
  plainScope,
  planFor,
  ranked,
  rankedTitle,
  shortName,
  standing,
  TIER_LABELS,
  tradeFor,
  triage,
  type Action,
  type Intent,
  type Tier,
  type Zone,
} from "@/lib/homeTriage";
import "@/components/home/landing.css";
import "./triage.css";

type Props = {
  rows: RecordRow[];
  /** "5343 Lenora Ave, San José 95124": how notes name the house. */
  place: string;
  /** Selling (from ?as=seller) starts on that reason; otherwise the last one they picked, or "Just bought". */
  initial?: Intent | null;
  email?: string | null;
  onDownload: () => void;
  onFind: () => void;
};

const KEY = "haleo.history.intent";
const cityPage = (rsn: string) => `https://permits.sanjoseca.gov/public-portal/permit?folderRSN=${encodeURIComponent(rsn)}`;
const readOn = () => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function useIntent(initial?: Intent | null) {
  const [intent, setIntent] = useState<Intent | null>(() => {
    if (initial) return initial;
    try {
      const v = sessionStorage.getItem(KEY);
      if (INTENTS.some((i) => i.key === v)) return v as Intent;
    } catch {
      /* private window: the default is fine */
    }
    return null;
  });
  const choose = (k: Intent) => {
    setIntent(k);
    track("history_intent_chosen", { intent: k });
    try {
      sessionStorage.setItem(KEY, k);
    } catch {
      /* ignore */
    }
  };
  return [intent, choose] as const;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement("textarea");
    t.value = text;
    t.setAttribute("readonly", "");
    t.style.position = "fixed";
    t.style.opacity = "0";
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand("copy");
    t.remove();
    return ok;
  }
}

function CopyButton({ text, label, what, quiet = false }: { text: string; label: string; what: string; quiet?: boolean }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 2200);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      className={quiet ? "tg-btn quiet" : "tg-btn"}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          track("history_note_copied", { what });
        }
      }}
    >
      <span aria-live="polite">{done ? "Copied. Paste it anywhere" : label}</span>
      <span className="tg-ico" aria-hidden>
        {done ? "✓" : "⧉"}
      </span>
    </button>
  );
}

/** Where the phone can, hand the note straight to Messages, WhatsApp or mail. */
function ShareButton({ text, title, what }: { text: string; title: string; what: string }) {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return null;
  return (
    <button
      type="button"
      className="tg-btn quiet"
      onClick={async () => {
        try {
          await navigator.share({ title, text });
          track("history_note_shared", { what });
        } catch {
          /* they closed the sheet */
        }
      }}
    >
      Share <span className="tg-ico" aria-hidden>↗</span>
    </button>
  );
}

const scrollTo = (z: Zone) => document.getElementById(`tg-${z}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

function ActionButton({ a, quiet, onDownload, onFind, intent }: { a: Action; quiet?: boolean; onDownload: () => void; onFind: () => void; intent: Intent }) {
  if (a.kind === "copy")
    return (
      <>
        <CopyButton text={a.text} label={a.label} what={`plan_${intent}`} quiet={quiet} />
        <ShareButton text={a.text} title="Permits on file" what={`plan_${intent}`} />
      </>
    );
  const go = () => {
    track("history_action_clicked", { intent, action: a.kind, label: a.label });
    if (a.kind === "scroll") {
      if (a.to === "systems") document.getElementById("tg-systems")?.setAttribute("open", "");
      scrollTo(a.to);
    }
    else if (a.kind === "download") onDownload();
    else onFind();
  };
  return (
    <button type="button" className={quiet ? "tg-btn quiet" : "tg-btn"} onClick={go}>
      {a.label} <span className="tg-ico" aria-hidden>→</span>
    </button>
  );
}

/** "We can get this done": the paid closeout service (city permit fees plus Haleo's fee), coming soon. One email, honestly a waitlist. */
function CloseoutWaitlist({ r, place, email: given }: { r: RecordRow; place: string; email?: string | null }) {
  const [email, setEmail] = useState(given ?? "");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [nudge, setNudge] = useState<string | null>(null);
  const join = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setNudge("Add an email we can write to.");
    setState("busy");
    const { error } = await supabase
      .from("waitlist")
      .insert({ email: email.trim(), project_type: "permit_closeout", message: `${place} · permit ${r.permit ?? "?"} · ${plainScope(r)} · ${standing(r)}` });
    // Already on a list with this email: still in, and we say so.
    if (error && !/duplicate/i.test(error.message)) {
      setState("idle");
      return setNudge("That didn't go through. Try again in a moment.");
    }
    track("history_closeout_waitlist_joined", { permit: r.permit, again: !!error });
    setState("done");
  };
  if (state === "done")
    return (
      <div className="tg-wait done" role="status">
        <b>You're on the list.</b> We'll write to {email.trim()} when Haleo can close out permits like this one on your street.
      </div>
    );
  return (
    <form className="tg-wait" onSubmit={join} noValidate>
      <b>We close it out for you.</b>
      <p>
        Haleo follows a permit like this one through to its final sign-off, so you don't have to chase the city or the inspector. It's a paid service: the city's own
        permit fees, plus our fee for seeing it through. You'll see both, for this permit, before you pay anything.
      </p>
      <p>It isn't open yet. Leave your email and we'll write when it is.</p>
      <div className="tg-wait-row">
        <input
          type="email"
          autoComplete="email"
          placeholder="you@email.com"
          aria-label="Your email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setNudge(null);
          }}
        />
        <button type="submit" className="tg-btn" disabled={state === "busy"}>
          {state === "busy" ? "Adding you…" : "Join the waitlist"}
        </button>
      </div>
      {nudge && <p className="tg-err">{nudge}</p>}
    </form>
  );
}

type Path = "you" | "haleo";

/**
 * One permit worth a look, and how to close it out. Where Haleo can do it easily, an
 * either/or: you do it (ink: you're in charge) or Haleo does it (amber: ours, always).
 * Everywhere else, just the way to do it yourself.
 */
function WatchCard({ r, why, place, email, intent }: { r: RecordRow; why: string; place: string; email?: string | null; intent: Intent }) {
  const [path, setPath] = useState<Path | null>(null);
  const easy = easyCloseout(r);
  const trade = tradeFor(r);
  const note = permitNote(r, place);
  const pick = (p: Path) => {
    const next = path === p ? null : p;
    setPath(next);
    if (next) track("history_path_chosen", { path: next, permit: r.permit, year: r.year, intent });
    if (next === "haleo") track("history_closeout_interest", { permit: r.permit, year: r.year, intent });
  };
  return (
    <article className="tg-card">
      <div className="tg-card-top">
        <span className="tg-yr">{r.year ?? "—"}</span>
        <span className="tg-pill hmm">{standing(r)}</span>
      </div>
      <h4>{plainScope(r)}</h4>
      <p className="tg-why-line">{why}</p>
      <p className="tg-meta">
        Permit {r.permit ?? "number not on file"} <span className="tg-src">Public record</span>
      </p>

      <p className="tg-ask-sm">{easy ? "Two ways to close it out" : "How to close it out"}</p>
      <div className={`tg-paths${easy ? "" : " one"}`} role="group" aria-label="How to close it out">
        <button type="button" className="tg-path you" aria-pressed={path === "you"} onClick={() => pick("you")}>
          <span className="tg-path-k">You do it</span>
          <span className="tg-path-d">Send a licensed {trade} the note we wrote.</span>
          <span className="tg-path-go" aria-hidden>{path === "you" ? "−" : "+"}</span>
        </button>
        {easy && (
          <button type="button" className="tg-path haleo" aria-pressed={path === "haleo"} onClick={() => pick("haleo")}>
            <span className="tg-path-k">
              Haleo does it
            </span>
            <span className="tg-path-d">We see it through to the final sign-off.</span>
            <span className="tg-path-go" aria-hidden>{path === "haleo" ? "−" : "+"}</span>
          </button>
        )}
      </div>

      {path === "you" && (
        <div className="tg-do">
          <p>{REASSURE}</p>
          <ol className="tg-steps">
            <li>Send this to a licensed {trade}.</li>
            <li>They check the work and ask the city for the final inspection.</li>
            <li>The inspector signs it off, and the city's file shows it.</li>
          </ol>
          <blockquote>{note}</blockquote>
          <div className="tg-row">
            <CopyButton text={note} label="Copy the note" what="permit_note" />
            <ShareButton text={note} title={`Permit ${r.permit ?? ""}`} what="permit_note" />
          </div>
          {r.rsn && (
            <a className="tg-link" href={cityPage(r.rsn)} target="_blank" rel="noreferrer">
              See this permit on the city's portal ↗
            </a>
          )}
        </div>
      )}
      {path === "haleo" && <CloseoutWaitlist r={r} place={place} email={email} />}
    </article>
  );
}

export default function HomeTriage({ rows, place, initial, email, onDownload, onFind }: Props) {
  const t = useMemo(() => triage(rows), [rows]);
  const [intent, choose] = useIntent(initial);
  const [asking, setAsking] = useState(false);
  const still = useReducedMotion();
  const plan = useMemo(() => (intent ? planFor(intent, t, place, readOn()) : null), [intent, t, place]);
  const list = useMemo(() => (intent ? ranked(t, intent) : []), [intent, t]);
  const chip = INTENTS.find((i) => i.key === intent)?.chip;
  const done = t.recent.filter((r) => r.state === "finaled");
  const tiers = ([1, 2, 3] as Tier[]).map((tier) => ({ tier, items: list.filter((x) => x.tier === tier) })).filter((g) => g.items.length);
  const showAsk = !intent || asking;

  return (
    <div className="tg">
      {/* The facts first, plainly. What to do about them waits until we know why they're here. */}
      <section className="tg-now" aria-labelledby="tg-now-h">
        <p className="eyebrow">What the city's file says</p>
        <h2 id="tg-now-h">{t.headline}</h2>
      </section>

      <section className="tg-intent print-hide" aria-labelledby="tg-ask">
        {showAsk ? (
          <>
            <p id="tg-ask" className="tg-ask-q">
              What brings you to this house?
            </p>
            <p className="tg-ask-sub">Tell us, and we'll put what to do first, first.</p>
            <div className="tg-choices" role="radiogroup" aria-labelledby="tg-ask">
              {INTENTS.map((i) => (
                <button
                  key={i.key}
                  type="button"
                  role="radio"
                  aria-checked={intent === i.key}
                  className="tg-choice"
                  onClick={() => {
                    choose(i.key);
                    setAsking(false);
                  }}
                >
                  <b>{i.chip}</b>
                  <span>{i.why}</span>
                  <span className="tg-choice-go" aria-hidden>
                    →
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="tg-for">
            For you: <b>{chip}</b>
            <button type="button" onClick={() => setAsking(true)}>
              Change
            </button>
          </p>
        )}
      </section>

      {intent && plan && !asking && (
        <motion.div key={intent} initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
          <section className="tg-plan print-hide" aria-labelledby="tg-plan-h">
            <h3 id="tg-plan-h">{rankedTitle(list, intent)}</h3>
            <p>{plan.body}</p>
            {done.length > 0 && (
              <p className="tg-good">
                <span aria-hidden>✓</span> Signed off since {RECENT_FROM}: {done.slice(0, 3).map((r) => `${r.year} ${shortName(r)}`).join(" · ")}
              </p>
            )}
            <div className="tg-row">
              <ActionButton a={plan.primary} intent={intent} onDownload={onDownload} onFind={onFind} />
              <ActionButton a={plan.secondary} intent={intent} quiet onDownload={onDownload} onFind={onFind} />
            </div>
          </section>

          {tiers.length > 0 && (
            <section id="tg-watch" className="tg-zone" aria-label="What to do, in order">
              {tiers.map((g) => (
                <div key={g.tier} className="tg-tiergroup">
                  <div className="tg-tier-h">
                    <h3 className={`tg-tier t${g.tier}`}>{TIER_LABELS[intent][g.tier]}</h3>
                    <span className="tg-src">Our read</span>
                  </div>
                  <div className="tg-cards">
                    {g.items.map((x) => (
                      <WatchCard key={x.r.permit ?? x.r.what} r={x.r} why={x.why} place={place} email={email} intent={intent} />
                    ))}
                  </div>
                </div>
              ))}
              {t.patterns.map((p) => (
                <p className="tg-notice" key={p}>
                  <span className="tg-notice-tag">Haleo noticed</span>
                  {p}
                </p>
              ))}
            </section>
          )}
        </motion.div>
      )}

      {t.systems.length > 0 && (
        <details className="tg-older" id="tg-systems">
          <summary>
            <span>
              <b>What's installed</b> · by system, with how long ago
            </span>
            <span aria-hidden className="tg-older-plus">
              +
            </span>
          </summary>
          <p className="tg-older-note">
            Our reading of the city's file. <span className="tg-src">Our inference</span>
          </p>
          <div className="tg-bento">
            {t.systems.map((g) => (
              <div className="tg-tile" key={g.key}>
                <p className="tg-tile-h">{g.title}</p>
                <ul>
                  {g.items.map((it, i) => (
                    <li key={i}>
                      <span className="tg-age">
                        {it.age === null ? "—" : it.age === 0 ? "This year" : `${it.age} yr${it.age === 1 ? "" : "s"}`}
                        <small>{it.year ?? ""}</small>
                      </span>
                      <span className="tg-what">
                        {it.label}
                        <span className={`tg-dot ${it.loose ? "hmm" : it.state === "finaled" ? "ok" : ""}`}>{it.loose ? "No final" : it.state === "finaled" ? "Signed off" : it.standing}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

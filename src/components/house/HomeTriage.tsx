/**
 * The home history, read for the person: what the city's file says, then every permit
 * with no final sign-off, each with its two ways to close it out: "You do it" (the
 * steps and a note already written) and, where it's trade work, "Haleo does it" (the
 * paid closeout, a waitlist for now). Older gaps one tap down, then what's installed.
 * Why they're here is asked last (IntentAsk), after everything they paid for; their
 * answer lines up the next step and reorders the permits. The city's own words stay one tap away.
 * Logic and words: lib/homeTriage.ts. Styles: house/triage.css (inside .hl).
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import {
  INTENTS,
  REASSURE,
  RECENT_FROM,
  countWord,
  easyCloseout,
  isLoose,
  permitNote,
  plainScope,
  planFor,
  ranked,
  rankedTitle,
  shortName,
  standing,
  tierLabels,
  tradeFor,
  triage,
  whyItMatters,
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
  /** Why they're here, once they've said (IntentAsk, at the bottom). Until then, the order is by what the work was. */
  intent: Intent | null;
  email?: string | null;
};

const KEY = "haleo.history.intent";
const cityPage = (rsn: string) => `https://permits.sanjoseca.gov/public-portal/permit?folderRSN=${encodeURIComponent(rsn)}`;
const readOn = () => new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/** Why they're here: ?as=seller starts on selling; otherwise the last one they picked this visit. */
export function useIntent(initial?: Intent | null) {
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
function CloseoutWaitlist({ r, place, email: given, easy }: { r: RecordRow; place: string; email?: string | null; easy: boolean }) {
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
    track("history_closeout_waitlist_joined", { permit: r.permit, again: !!error, easy });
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
      {!easy && (
        <p>
          {r.year !== null && r.year < new Date().getFullYear() - 10 ? "An older permit" : "Work like this"} can need more than one inspection, sometimes plans or a fresh permit. We'll tell you what this one needs first.
        </p>
      )}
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
 * One permit with no final sign-off, and two ways to close it out: you do it (ink:
 * you're in charge; the steps and a note already written) or Haleo does it (amber:
 * ours, always; the paid closeout). Swap-in-place trade work we see straight through;
 * older or bigger work we scope first, and say so.
 */
function WatchCard({ r, why, place, email, intent }: { r: RecordRow; why: string; place: string; email?: string | null; intent: Intent | null }) {
  const [path, setPath] = useState<Path | null>(null);
  const easy = easyCloseout(r);
  const trade = tradeFor(r);
  const note = permitNote(r, place);
  const pick = (p: Path) => {
    const next = path === p ? null : p;
    setPath(next);
    if (next) track("history_path_chosen", { path: next, permit: r.permit, year: r.year, intent });
    if (next === "haleo") track("history_closeout_interest", { permit: r.permit, year: r.year, intent, easy });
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

      <p className="tg-ask-sm">Two ways to close it out</p>
      <div className="tg-paths" role="group" aria-label="How to close it out">
        <button type="button" className="tg-path you" aria-pressed={path === "you"} onClick={() => pick("you")}>
          <span className="tg-path-k">You do it</span>
          <span className="tg-path-d">Send a licensed {trade} the note we wrote.</span>
          <span className="tg-path-go" aria-hidden>{path === "you" ? "−" : "+"}</span>
        </button>
        <button type="button" className="tg-path haleo" aria-pressed={path === "haleo"} onClick={() => pick("haleo")}>
          <span className="tg-path-k">Haleo does it</span>
          <span className="tg-path-d">{easy ? "We see it through to the final sign-off." : "We find out what it'll take, then see it through."}</span>
          <span className="tg-path-go" aria-hidden>{path === "haleo" ? "−" : "+"}</span>
        </button>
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
      {path === "haleo" && <CloseoutWaitlist r={r} place={place} email={email} easy={easy} />}
    </article>
  );
}

export default function HomeTriage({ rows, place, intent, email }: Props) {
  const t = useMemo(() => triage(rows), [rows]);
  const list = useMemo(() => ranked(t, intent), [intent, t]);
  const labels = tierLabels(intent);
  const tiers = ([1, 2, 3] as Tier[]).map((tier) => ({ tier, items: list.filter((x) => x.tier === tier) })).filter((g) => g.items.length);
  // Before 2000 and never signed off: the same gap, the same two ways to close it, tucked one tap down.
  const olderLoose = useMemo(() => t.older.filter(isLoose).sort((a, b) => (b.year ?? 0) - (a.year ?? 0)), [t]);

  return (
    <div className="tg">
      {/* The facts first, plainly, then what to do about each one. */}
      <section className="tg-now" aria-labelledby="tg-now-h">
        <p className="eyebrow">What the city's file says</p>
        <h2 id="tg-now-h">{t.headline}</h2>
        {t.watch.length > 0 && <p className="tg-sub">{t.sub}</p>}
      </section>

      {tiers.length > 0 && (
        <section id="tg-watch" className="tg-zone" aria-label="Permits with no final sign-off, and what to do about each">
          {tiers.map((g) => (
            <div key={g.tier} className="tg-tiergroup">
              <div className="tg-tier-h">
                <h3 className={`tg-tier t${g.tier}`}>{labels[g.tier]}</h3>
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

      {olderLoose.length > 0 && (
        <details className="tg-older" id="tg-older-loose">
          <summary>
            <span>
              <b>
                {tiers.length ? "And " : ""}
                {countWord(olderLoose.length).toLowerCase()} from before {RECENT_FROM}
              </b>{" "}
              · also no final sign-off
            </span>
            <span aria-hidden className="tg-older-plus">
              +
            </span>
          </summary>
          <p className="tg-older-note">
            Older gaps rarely come up, but a buyer's inspector can still ask. The same two ways to close them out. <span className="tg-src">Public record</span>
          </p>
          <div className="tg-cards">
            {olderLoose.map((r) => (
              <WatchCard key={r.permit ?? r.what} r={r} why={whyItMatters(r)} place={place} email={email} intent={intent} />
            ))}
          </div>
        </details>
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

type AskProps = {
  rows: RecordRow[];
  place: string;
  intent: Intent | null;
  choose: (k: Intent) => void;
  onDownload: () => void;
  onFind: () => void;
};

/**
 * At the very end, after everything they paid for: what's next for them and this house.
 * One tap lines up the next step (a note already written) and reorders the permits above.
 */
export function IntentAsk({ rows, place, intent, choose, onDownload, onFind }: AskProps) {
  const t = useMemo(() => triage(rows), [rows]);
  const [asking, setAsking] = useState(false);
  const still = useReducedMotion();
  const plan = useMemo(() => (intent ? planFor(intent, t, place, readOn()) : null), [intent, t, place]);
  const list = useMemo(() => (intent ? ranked(t, intent) : []), [intent, t]);
  const chip = INTENTS.find((i) => i.key === intent)?.chip;
  const done = t.recent.filter((r) => r.state === "finaled");
  const showAsk = !intent || asking;
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        track("history_intent_shown", { had: intent ?? "none" });
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
    // Once per visit, whatever they pick after.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section ref={ref} className="tg-last print-hide" aria-labelledby="tg-ask">
      {showAsk ? (
        <>
          <p className="eyebrow">Before you go</p>
          <h2 id="tg-ask" className="tg-last-q">
            So, what's next for you and this house?
          </h2>
          <p className="tg-last-sub">Tell us and we'll line up the one thing worth doing first, with the note already written. Or skip it. Everything above is yours either way.</p>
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
        intent &&
        plan && (
          <motion.div key={intent} initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
            <section className="tg-plan" aria-labelledby="tg-plan-h">
              <p className="tg-for">
                For you: <b>{chip}</b>
                <button type="button" onClick={() => setAsking(true)}>
                  Change
                </button>
              </p>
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
              {list.length > 0 && (
                <p className="tg-plan-up">
                  <button type="button" onClick={() => scrollTo("watch")}>
                    The permits above are now in that order ↑
                  </button>
                </p>
              )}
            </section>
          </motion.div>
        )
      )}
    </section>
  );
}

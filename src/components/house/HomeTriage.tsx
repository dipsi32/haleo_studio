/**
 * The home history, read for the person: what matters right now, why they're here
 * (four one-tap reasons that reorder the page and rewrite the next step), then the
 * zones in that order: worth a look, what's installed, signed-off work, older history.
 * Every permit worth a look carries "What do I do?" and, where closing it out is trade
 * work, "We can get this done" (a waitlist). The city's own words stay one tap away.
 * Logic and words: lib/homeTriage.ts. Styles: house/triage.css (inside .hl).
 */
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import {
  DEFAULT_INTENT,
  INTENTS,
  REASSURE,
  RECENT_FROM,
  easyCloseout,
  permitNote,
  plainScope,
  planFor,
  standing,
  tradeFor,
  triage,
  type Action,
  type Intent,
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
  const [intent, setIntent] = useState<Intent>(() => {
    if (initial) return initial;
    try {
      const v = sessionStorage.getItem(KEY);
      if (INTENTS.some((i) => i.key === v)) return v as Intent;
    } catch {
      /* private window: the default is fine */
    }
    return DEFAULT_INTENT;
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
    if (a.kind === "scroll") scrollTo(a.to);
    else if (a.kind === "download") onDownload();
    else onFind();
  };
  return (
    <button type="button" className={quiet ? "tg-btn quiet" : "tg-btn"} onClick={go}>
      {a.label} <span className="tg-ico" aria-hidden>→</span>
    </button>
  );
}

/** The city's own words for one permit, one tap away, so pros can check our reading. */
function Raw({ r }: { r: RecordRow }) {
  const facts = [
    ["Permit", r.permit],
    ["City's title", r.what],
    ["Type", r.detail.type],
    ["Applied", r.detail.applied?.slice(0, 10)],
    ["Issued", r.detail.issued?.slice(0, 10)],
    ["Final", r.detail.finaled?.slice(0, 10)],
    ["Expires", r.state === "finaled" ? null : r.detail.expires?.slice(0, 10)],
    ["Status", r.stateLabel],
  ].filter((x): x is [string, string] => !!x[1]);
  return (
    <details className="tg-raw">
      <summary>View the city's own words</summary>
      <dl>
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {r.detail.description && <pre>{r.detail.description}</pre>}
      {r.rsn && (
        <a href={cityPage(r.rsn)} target="_blank" rel="noreferrer">
          Open it on the city's permit portal ↗
        </a>
      )}
    </details>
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
      <b>We close it out for you. Coming soon.</b>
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
function WatchCard({ r, place, email }: { r: RecordRow; place: string; email?: string | null }) {
  const [path, setPath] = useState<Path | null>(null);
  const easy = easyCloseout(r);
  const trade = tradeFor(r);
  const note = permitNote(r, place);
  const pick = (p: Path) => {
    const next = path === p ? null : p;
    setPath(next);
    if (next) track("history_path_chosen", { path: next, permit: r.permit, year: r.year });
    if (next === "haleo") track("history_closeout_interest", { permit: r.permit, year: r.year });
  };
  return (
    <article className="tg-card">
      <div className="tg-card-top">
        <span className="tg-yr">{r.year ?? "—"}</span>
        <span className="tg-pill hmm">{standing(r)}</span>
      </div>
      <h4>{plainScope(r)}</h4>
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
              Haleo does it <span className="tg-soon">Coming soon</span>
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
      <Raw r={r} />
    </article>
  );
}

function ZoneBox({ id, title, note, children }: { id: Zone; title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="tg-zone-h">
        <h3 id={`tg-${id}-h`}>{title}</h3>
        {note && <p>{note}</p>}
      </div>
      {children}
    </>
  );
}

export default function HomeTriage({ rows, place, initial, email, onDownload, onFind }: Props) {
  const t = useMemo(() => triage(rows), [rows]);
  const [intent, choose] = useIntent(initial);
  const plan = useMemo(() => planFor(intent, t, place, readOn()), [intent, t, place]);
  const still = useReducedMotion();
  const why = INTENTS.find((i) => i.key === intent)?.why;
  const olderLoose = t.older.filter((r) => r.state === "expired" || r.state === "open").length;

  const zones: Record<Zone, ReactNode> = {
    watch: t.watch.length ? (
      <ZoneBox id="watch" title={plan.watchTitle} note="No final sign-off in the city's file. Newest first.">
        <div className="tg-cards">
          {t.watch.map((r) => (
            <WatchCard key={r.permit ?? r.what} r={r} place={place} email={email} />
          ))}
        </div>
      </ZoneBox>
    ) : null,
    systems: t.systems.length ? (
      <ZoneBox id="systems" title="What's installed in your home" note={<>By system, newest first, with how long ago. <span className="tg-src">Our reading of the city's file</span></>}>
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
        {t.patterns.map((p) => (
          <p className="tg-notice" key={p}>
            <span className="tg-notice-tag">Haleo noticed</span>
            {p}
          </p>
        ))}
      </ZoneBox>
    ) : null,
    recent: t.recent.length ? (
      <ZoneBox id="recent" title={plan.recentTitle}>
        <ul className="tg-list">
          {t.recent.map((r) => (
            <li key={r.permit ?? r.what}>
              <span className="tg-yr">{r.year}</span>
              <div>
                <p className="tg-list-what">{plainScope(r)}</p>
                <p className="tg-meta">
                  <span className={`tg-pill ${r.state === "finaled" ? "ok" : ""}`}>{standing(r)}</span> Permit {r.permit}
                </p>
                <Raw r={r} />
              </div>
            </li>
          ))}
        </ul>
      </ZoneBox>
    ) : null,
    older: t.older.length ? (
      <details className="tg-older" id="tg-older-d">
        <summary>
          <span>
            <b>
              Older history{t.olderSpan ? `, ${t.olderSpan[0]}–${t.olderSpan[1]}` : ""}
            </b>{" "}
            · {t.older.length} {t.older.length === 1 ? "permit" : "permits"}
            {olderLoose ? ` · ${olderLoose} with no final` : ""}
          </span>
          <span aria-hidden className="tg-older-plus">+</span>
        </summary>
        <p className="tg-older-note">
          Kept down here so the recent work comes first. The city marks most permits this old "Closed" without a final date, and its file doesn't say why.
        </p>
        <ul className="tg-list compact">
          {t.older.map((r) => (
            <li key={r.permit ?? r.what}>
              <span className="tg-yr">{r.year ?? "—"}</span>
              <div>
                <p className="tg-list-what">{plainScope(r)}</p>
                <p className="tg-meta">
                  {r.stateLabel} · Permit {r.permit}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </details>
    ) : null,
  };

  const stats: { n: number; label: string; tone: string; to: Zone }[] = [
    { n: t.watch.length, label: "worth a look", tone: "hmm", to: "watch" },
    { n: t.recent.length, label: t.recent.every((r) => r.state === "finaled") ? `signed off since ${RECENT_FROM}` : `since ${RECENT_FROM}, no loose ends`, tone: "ok", to: "recent" },
    { n: t.older.length, label: t.olderSpan ? `older, ${t.olderSpan[0]}–${t.olderSpan[1]}` : "older", tone: "", to: "older" },
  ];

  return (
    <div className="tg">
      <section className="tg-now" aria-labelledby="tg-now-h">
        <p className="eyebrow">What matters right now</p>
        <h2 id="tg-now-h">{t.headline}</h2>
        <p className="tg-sub">{t.sub}</p>
        <div className="tg-stats">
          {stats
            .filter((s) => s.n > 0)
            .map((s) => (
              <button key={s.to} type="button" className={`tg-stat ${s.tone}`} onClick={() => {
                  if (s.to === "older") document.getElementById("tg-older-d")?.setAttribute("open", "");
                  scrollTo(s.to);
                }}>
                <b>{s.n}</b>
                <span>{s.label}</span>
              </button>
            ))}
        </div>
      </section>

      <section className="tg-intent print-hide" aria-labelledby="tg-ask">
        <p id="tg-ask" className="tg-ask">
          What brings you here today?
        </p>
        <div className="tg-chips" role="radiogroup" aria-labelledby="tg-ask">
          {INTENTS.map((i) => (
            <button key={i.key} type="button" role="radio" aria-checked={intent === i.key} className="tg-chip" onClick={() => choose(i.key)}>
              {intent === i.key && <motion.span layoutId="tg-lens" className="tg-lens" transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }} />}
              <span className="tg-chip-t">{i.chip}</span>
            </button>
          ))}
        </div>
        <p className="tg-why">{why}</p>
      </section>

      <motion.section key={intent} className="tg-plan print-hide" initial={still ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }}>
        <h3>{plan.title}</h3>
        <p>{plan.body}</p>
        {plan.primary.kind === "copy" && <blockquote>{plan.primary.text}</blockquote>}
        <div className="tg-row">
          <ActionButton a={plan.primary} intent={intent} onDownload={onDownload} onFind={onFind} />
          <ActionButton a={plan.secondary} intent={intent} quiet onDownload={onDownload} onFind={onFind} />
        </div>
      </motion.section>

      <LayoutGroup>
        {plan.order
          .filter((z) => zones[z])
          .map((z) => (
            <motion.section key={z} id={`tg-${z}`} layout={still ? false : "position"} transition={{ type: "spring", stiffness: 300, damping: 34 }} className={`tg-zone tg-zone-${z}`}>
              {zones[z]}
            </motion.section>
          ))}
      </LayoutGroup>
    </div>
  );
}

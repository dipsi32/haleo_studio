/**
 * The homepage, for anyone who arrives without a ?for= intent. One job: get them to type
 * their address and read their house's black box ($4.99). Second job: the $49 hiring kit.
 * Styles live in ./landing.css, scoped under .hl. Words live in lib/landingCopy.ts.
 */
import { Fragment, useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import Wordmark from "@/components/Wordmark";
import { Link, useNavigate } from "react-router-dom";
import { track } from "@/lib/analytics";
import { useStreetSuggest } from "@/hooks/useStreetSuggest";
import { houseUrl } from "@/lib/houseLookup";
import { DISCLAIMER } from "@/lib/homeCopy";
import { CLOSING, DOCK, DOSSIER, FAQ, FOOT, HOW, KIT, LANDING_HERO, MARQUEE, OFFER, SAMPLE_PATH, houseLink, STORY_LIST_PRICE, STORY_PROMO, STORY_PRICE } from "@/lib/landingCopy";
import "./landing.css";

type From = "hero" | "how" | "closing";

export default function Landing({ onHire }: { onHire: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const heroInput = useRef<HTMLInputElement>(null);

  // Scroll reveals: each block fades up once, the first time it comes on screen.
  useEffect(() => {
    const els = root.current?.querySelectorAll<HTMLElement>(".reveal") ?? [];
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Arriving at /#faq (or any section) from another page: scroll there once it's drawn.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);

  // The phone dock: up once the hero has scrolled away, down while the $4.99 offer
  // or the closing ask is on screen (they have their own buttons). Measured on scroll,
  // so a fast fling past a section can't leave it stuck.
  const [dock, setDock] = useState(false);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = root.current;
      if (!el) return;
      const h = window.innerHeight;
      const onScreen = (sel: string) => {
        const r = el.querySelector(sel)?.getBoundingClientRect();
        return Boolean(r && r.top < h && r.bottom > 0);
      };
      const hero = el.querySelector(".hero")?.getBoundingClientRect();
      const pastHero = Boolean(hero && hero.bottom < 0);
      setDock(pastHero && !onScreen("#story") && !onScreen("#ask"));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Back to the top address box, ready to type.
  const toHeroBox = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.setTimeout(() => heroInput.current?.focus({ preventScroll: true }), 400);
  };

  return (
    <div className="hl" ref={root}>
      <header className="site-head">
        <div className="head-in">
          <Wordmark href="#top" label="Haleo, back to top" />
          <ul className="nav-links">
            <li className="hide-m"><a href="#how">How it works</a></li>
            <li className="hide-m"><a href="#story">The {DOSSIER}</a></li>
            <li className="hide-m"><a href="#kit">The $49 kit</a></li>
            <li className="hide-m"><a href="#faq">Fair questions</a></li>
            <li><Link to="/block" onClick={() => track("block_doorway_clicked", { door: "home_nav" })}>Around the block</Link></li>
            <li><Link className="signin" to="/login">Sign in</Link></li>
          </ul>
        </div>
      </header>

      <main id="top">
        {/* ============ Hero ============ */}
        <section className="hero">
          <div className="wrap">
            <p className="eyebrow">{LANDING_HERO.eyebrow}</p>
            <h1>
              {LANDING_HERO.titleLead} <em>{LANDING_HERO.titleTurn}</em>
            </h1>
            <p className="hero-sub">{LANDING_HERO.sub}</p>
            <Lookup from="hero" inputRef={heroInput} />
            <Terms from="hero" />
          </div>
        </section>

        {/* ============ Marquee ============ */}
        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[0, 1].map((k) => (
              <div key={k}>
                {MARQUEE.map((m) => (
                  <Fragment key={m}>
                    <span>{m}</span>
                    <span><i>*</i></span>
                  </Fragment>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ============ $4.99 offer ============ */}
        <section className="offer" id="story">
          <div className="wrap">
            <div className="reveal">
              <p className="sec-eyebrow">{OFFER.eyebrow}</p>
              <h2 className="sec-h">{OFFER.title}</h2>
              <p className="sec-sub">{OFFER.sub}</p>
            </div>
            {/* How you get one: three steps. The address box itself is in the hero, once. */}
            <div className="steps3-wrap reveal" id="how" aria-label={HOW.eyebrow}>
              <ol className="steps3">
                {HOW.steps.map((s, i) => (
                  <li key={s.title}>
                    <span className="steps3-n" aria-hidden>
                      {i + 1}
                    </span>
                    <div>
                      <h3>
                        {i === 0 ? (
                          <button type="button" className="steps3-go" onClick={() => toHeroBox()}>
                            {s.title} <span className="arr" aria-hidden>↑</span>
                          </button>
                        ) : (
                          s.title
                        )}
                      </h3>
                      <p>{s.body}</p>
                      {"link" in s && s.link && (
                        <a className="leg-link" href={SAMPLE_PATH} target="_blank" rel="noopener" onClick={() => track("home_sample_opened", { from: "how" })}>
                          {s.link} <span className="arr">→</span>
                        </a>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="offer-grid">
              <div className="reveal">
                <ul className="whats-in">
                  {OFFER.items.map((it, i) => (
                    <li key={it.lead}>
                      <span className="n">0{i + 1}</span>
                      <span>
                        <b>{it.lead}</b> {it.rest}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="offer-cta">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      track("home_history_started", { from: "offer", has_address: false });
                      toHeroBox();
                    }}
                  >
                    {OFFER.cta} <span className="arr">→</span>
                  </button>
                  <span className="asidel">{OFFER.aside}</span>
                </div>
              </div>
              <div className="reveal">
                <div className="receipt" role="img" aria-label={`A receipt: Haleo ${DOSSIER}, everything included, regular price ${STORY_LIST_PRICE}, total ${STORY_PRICE} per home`}>
                  <p className="r-head">
                    Haleo
                    <br />
                    {DOSSIER}
                    <br />
                    ————————
                  </p>
                  <hr />
                  {OFFER.receipt.map(([k, v]) => (
                    <div className="r-line" key={k}>
                      <span>{k}</span>
                      <span className="dots" />
                      <span>{v}</span>
                    </div>
                  ))}
                  <hr />
                  <div className="r-total r-line">
                    <span>total, per home</span>
                    <span className="dots" />
                    <span>{STORY_PRICE}</span>
                  </div>
                  <hr />
                  <div className="barcode" />
                  <p className="r-free">{OFFER.thanks}</p>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* ============ $49 kit ============ */}
        <section id="kit">
          <div className="wrap">
            <div className="reveal">
              <p className="sec-eyebrow">{KIT.eyebrow}</p>
              <h2 className="sec-h">{KIT.title}</h2>
              <p className="sec-sub">{KIT.sub}</p>
            </div>
            <div className="kit-grid">
              <div className="reveal">
                <div className="kit">
                  <div className="kit-head-row">
                    <p className="kit-title">{KIT.label}</p>
                    <span className="price-tag">{KIT.tag}</span>
                  </div>
                  <div className="price-line">
                    <span className="price">$49</span>
                    <span className="price-note">
                      {KIT.note} <b>{KIT.noteBold}</b>
                    </span>
                  </div>
                  <p className="kit-lede">{KIT.lede}</p>
                  <div className="includes">
                    {KIT.items.map((it, i) => (
                      <div className={`inc${i === KIT.items.length - 1 ? " wide" : ""}`} key={it.title}>
                        <span className="mark">0{i + 1}</span>
                        <div>
                          <b>{it.title}</b>
                          <span>{it.body}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      track("home_door_chosen", { door: "hire" });
                      onHire();
                    }}
                  >
                    {KIT.button} <span className="arr">→</span>
                  </button>
                </div>
              </div>
              <div className="reveal side">
                <div className="side-note">
                  <h4>{KIT.sideTitle}</h4>
                  {KIT.side.map((s) =>
                    s.to.startsWith("#") ? (
                      <a
                        key={s.title}
                        className="side-item"
                        href={s.to}
                        onClick={(e) => {
                          e.preventDefault();
                          track("home_door_chosen", { door: "history" });
                          toHeroBox();
                        }}
                      >
                        <div>
                          <b>{s.title}</b>
                          <small>{s.body}</small>
                        </div>
                        <span className="p">{s.price}</span>
                      </a>
                    ) : (
                      <Link
                        key={s.title}
                        className="side-item"
                        to={s.to}
                        onClick={() => track("home_door_chosen", { door: "permit" })}
                      >
                        <div>
                          <b>{s.title}</b>
                          <small>{s.body}</small>
                        </div>
                        <span className="p">{s.price}</span>
                      </Link>
                    ),
                  )}
                </div>
                <p className="no-sponsors">
                  <b>{KIT.sponsorsBold}</b> {KIT.sponsors}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section id="faq">
          <div className="wrap">
            <div className="reveal">
              <p className="sec-eyebrow">{FAQ.eyebrow}</p>
              <h2 className="sec-h">{FAQ.title}</h2>
            </div>
            <div className="faq-list reveal">
              {FAQ.items.map((f, i) => (
                <details
                  key={f.q}
                  open={i === 0}
                  onToggle={(e) => {
                    if ((e.currentTarget as HTMLDetailsElement).open) track("home_faq_opened", { q: f.q });
                  }}
                >
                  <summary>
                    {f.q} <span className="pm" aria-hidden="true" />
                  </summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ============ Closing ============ */}
        <section className="close-cta" id="ask">
          <div className="wrap">
            <p className="sec-eyebrow" style={{ textAlign: "center" }}>
              {CLOSING.eyebrow}
            </p>
            <h2>
              {CLOSING.titleLead} <em>{CLOSING.titleTurn}</em>
            </h2>
            {/* One address box on the page, at the top: this takes them back to it. */}
            <button
              type="button"
              className="btn close-btn"
              onClick={() => {
                track("home_history_started", { from: "closing", has_address: false });
                toHeroBox();
              }}
            >
              {CLOSING.button} <span className="arr" aria-hidden>↑</span>
            </button>
          </div>
        </section>
      </main>

      <footer className="site-foot">
        <div className="wrap">
          <div className="foot-in">
            <div>
              <Wordmark href="#top" />
              <p className="foot-tag">{FOOT.tag}</p>
            </div>
            <ul className="foot-links">
              <li><a href="#how">How it works</a></li>
              <li><a href="#story">The {DOSSIER}</a></li>
              <li><a href="#kit">The $49 kit</a></li>
              <li><a href="#faq">Fair questions</a></li>
              <li><Link to="/block">Around the block</Link></li>
              <li><Link to="/pro">For contractors</Link></li>
              <li><Link to="/realtor">For realtors</Link></li>
              <li><Link to="/next">Not in San José?</Link></li>
              <li><Link to="/login">Sign in</Link></li>
            </ul>
          </div>
          <p className="foot-fine">
            © {new Date().getFullYear()} Haleo · San José, CA · {FOOT.fine} {DISCLAIMER}
          </p>
        </div>
      </footer>

      <div className={`dock${dock ? " show" : ""}`} aria-hidden={!dock}>
        <div className="d-txt">
          {DOCK.text}
          <small>{DOCK.small}</small>
        </div>
        <a
          className="btn"
          href="#story"
          tabIndex={dock ? 0 : -1}
          onClick={() => track("home_history_started", { from: "dock", has_address: false })}
        >
          {DOCK.button}
        </a>
      </div>
    </div>
  );
}

/** The address box: their address, straight to their house page. Suggestions come from
 *  the city's own address list (useStreetSuggest); one tap goes straight to the house. */
function Lookup({ from, inputRef }: { from: From; inputRef?: RefObject<HTMLInputElement> }) {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const [nudge, setNudge] = useState(false);
  const own = useRef<HTMLInputElement>(null);
  const input = inputRef ?? own;
  const suggest = useStreetSuggest(
    value,
    (a) => {
      setValue(a.zip ? `${a.street}, ${a.zip}` : a.street);
      if (!a.zip) return input.current?.focus();
      track("home_history_started", { from, has_address: true });
      navigate(houseUrl(a.street, a.zip));
    },
    `home_${from}`,
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim()) {
      setNudge(true);
      input.current?.focus();
      return;
    }
    track("home_history_started", { from, has_address: true });
    navigate(houseLink(value));
  };
  return (
    <form className="lookup" noValidate onSubmit={submit}>
      <div className="sugg">
        <input
          ref={input}
          className={nudge ? "nudge" : undefined}
          type="text"
          inputMode="text"
          autoComplete="off"
          placeholder={LANDING_HERO.placeholder}
          aria-label="Your street address"
          value={value}
          {...suggest.inputProps}
          onChange={(e) => {
            setValue(e.target.value);
            setNudge(false);
          }}
        />
        {suggest.list}
      </div>
      <button className="btn" type="submit">
        {LANDING_HERO.button} <span className="arr">→</span>
      </button>
    </form>
  );
}

function Terms({ from }: { from: From }) {
  return (
    <p className="hero-terms">
      <s className="was">{STORY_LIST_PRICE}</s> <b>{LANDING_HERO.terms}</b>
      <span className="dot">·</span>
      <span className="promo">{STORY_PROMO}</span>
      <span className="dot">·</span>
      <a href={SAMPLE_PATH} target="_blank" rel="noopener" onClick={() => track("home_sample_opened", { from })}>
        {LANDING_HERO.sample} →
      </a>
    </p>
  );
}

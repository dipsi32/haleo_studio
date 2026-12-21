/**
 * /sample-briefing: a made-up house's black box, opened in a new tab from the homepage
 * so people can see exactly what $4.99 gets them before they type their own address.
 */
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { SAMPLE, SITE_TITLE_SAMPLE } from "@/lib/landingCopy";
import "@/components/home/landing.css";

export default function SampleBriefing() {
  useEffect(() => {
    const was = document.title;
    document.title = SITE_TITLE_SAMPLE;
    return () => {
      document.title = was;
    };
  }, []);

  return (
    <div className="hl">
      <header className="mini-head">
        <div className="mini-in">
          <Link className="wordmark" to="/">
            haleo<span>.</span>
          </Link>
          <p className="mini-tag">{SAMPLE.tag}</p>
        </div>
      </header>

      <main className="sample-wrap">
        <p className="eyebrow">{SAMPLE.eyebrow}</p>
        <h1 className="brief-h">{SAMPLE.street}</h1>
        <p className="brief-sub">{SAMPLE.sub}</p>

        <div className="brief">
          <div className="brief-meta">
            <span className="pill tan">{SAMPLE.pills[0]}</span>
            <span className="pill sage">{SAMPLE.pills[1]}</span>
            <span className="pill warn">{SAMPLE.pills[2]}</span>
          </div>
          <ul className="brief-list">
            {SAMPLE.rows.map((r) => (
              <li key={r.year}>
                <span className="yr">{r.year}</span>
                <span className="txt">
                  <b>{r.title}</b>
                  {r.body ? ` ${r.body}` : ""}
                  {r.flag ? (
                    <>
                      {" "}
                      <span className="flag">{r.flag}</span>
                    </>
                  ) : null}
                  {r.after ? ` ${r.after}` : ""}
                </span>
                <span className={r.ok ? "ok" : "hmm"}>{r.status}</span>
              </li>
            ))}
          </ul>
          <p className="brief-verdict">{SAMPLE.verdict}</p>
        </div>

        <div className="cta-band">
          <h2>
            {SAMPLE.ctaLead} <em>{SAMPLE.ctaTurn}</em>
          </h2>
          <p className="cta-sub">{SAMPLE.ctaSub}</p>
          <Link className="btn" to="/">
            {SAMPLE.cta} <span className="arr">→</span>
          </Link>
        </div>
      </main>

      <footer className="sample-foot">
        <div className="foot-in">
          <p className="foot-tag">your permit pilot · made for homeowners, not for sponsors</p>
          <p className="foot-links">
            <Link to="/#faq">Fair questions</Link>
            <Link to="/#kit">The $49 kit</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}

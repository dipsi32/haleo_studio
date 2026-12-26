// "How old is everything?": a row of cards to swipe through, one per part of the house
// that wears out, most urgent first. Each card flips, like a card in a wallet:
//   A battery: how much of its typical life is left. Green and full, amber and
//     draining, red and nearly empty. A dashed battery with a "?" when we can't
//     date it (never "fine").
//   On the back, a service sticker, like the oil-change sticker on a windshield: the
//     one tune-up worth doing this year, whatever the age, with the payoff in numbers
//     where it can be put in numbers (the math and the source one tap away).
// One row instead of seven tall cards, so the sections below stay in reach.
// Every replacement and every tune-up goes on their job list (JobList), so it all
// reaches a contractor as one bigger job. Logic and wording: lib/houseAge.ts.
import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import { ageHeadline, houseAge, STATUS_LABEL, tuneupFor, type Aged } from "@/lib/houseAge";
import { replaceItem, tuneItem, type JobItem } from "@/lib/jobList";
import type { JobListApi } from "@/lib/useJobList";

type Props = { rows: RecordRow[]; jobs: JobListApi };

/** On the job list, or one tap to put it there. */
function AddButton({ item, jobs, label, where, strong }: { item: JobItem; jobs: JobListApi; label: string; where: string; strong?: boolean }) {
  const on = jobs.has(item.key);
  return (
    <button type="button" className={`jl-add${on ? " on" : ""}${strong ? " strong" : ""}`} aria-pressed={on} onClick={() => jobs.toggle(item, where)}>
      <span className="jl-add-i" aria-hidden>
        {on ? "✓" : "+"}
      </span>
      {on ? "On your job list" : label}
    </button>
  );
}

/** Life left, as a battery: the fill is the share of the typical life still ahead. */
function Battery({ a }: { a: Aged }) {
  const pct = a.left === null ? 0 : Math.max(a.status === "past" ? 6 : 10, Math.round(a.left * 100));
  return (
    <div className="ha-batt-wrap" aria-hidden>
      <div className={`ha-batt ${a.status}`}>
        <span className="ha-batt-cap" />
        {a.left === null ? <span className="ha-batt-q">?</span> : <span className="ha-batt-fill" style={{ height: `${pct}%` }} />}
      </div>
      <span className="ha-batt-age">{a.age === null ? "age ?" : a.age === 0 ? "new" : `${a.age} yr${a.age === 1 ? "" : "s"}`}</span>
    </div>
  );
}

/** Flip on a tap anywhere on the card that isn't its own button or link. */
const onCard = (flip: () => void) => (e: MouseEvent) => {
  if ((e.target as HTMLElement).closest("button, a, summary, details")) return;
  flip();
};

function Card({ a, flipped, onFlip, jobs, index, total }: { a: Aged; flipped: boolean; onFlip: () => void; jobs: JobListApi; index: number; total: number }) {
  const act = a.status === "past" || a.status === "due";
  const t = tuneupFor(a);
  const estimate = t?.source !== "Our inference";
  return (
    <li className={`hf ${a.status}${flipped ? " flipped" : ""}`} aria-roledescription="card" aria-label={`${a.part.name}, ${index + 1} of ${total}`}>
      <div className="hf-in">
        <div className="hf-face hf-front" aria-hidden={flipped} onClick={onCard(onFlip)}>
          <div className="hf-top">
            <Battery a={a} />
            <span className={`ha-pill ${a.status}`}>{STATUS_LABEL[a.status]}</span>
          </div>
          <h3>{a.part.name}</h3>
          <p className="hf-line">
            {a.line}
            {a.year !== null && <span className="tg-src">Public record</span>}
          </p>
          <p className="hf-next">{a.next}</p>
          {a.noFinal && <p className="hf-flag">Its permit has no final sign-off. It's in your permit history above.</p>}
          <div className="hf-foot">
            {act && <AddButton item={replaceItem(a)} jobs={jobs} label="Add replacing it to my job list" where={`age_${a.status}`} strong />}
            {t && (
              <button type="button" className="hf-tab" onClick={onFlip} tabIndex={flipped ? -1 : 0}>
                <span>Next service</span>
                <b>{t.title}</b>
                <i aria-hidden>↻</i>
              </button>
            )}
          </div>
        </div>
        {t && (
          <div className="hf-face hf-back" aria-hidden={!flipped} onClick={onCard(onFlip)}>
            <p className="hf-k">
              Next service <span>· {a.part.name}</span>
            </p>
            <h4>{t.title}</h4>
            <p className="hf-when">{t.when}</p>
            {t.gain && (
              <div className="hf-gain">
                <b>{t.gain.big}</b>
                {t.gain.small && <span>{t.gain.small}</span>}
              </div>
            )}
            <p className="hf-why">{t.why}</p>
            {t.extra && <p className="hf-extra">{t.extra}</p>}
            <details className="hf-math">
              <summary>{t.gain ? "How we worked it out" : "Where this comes from"}</summary>
              {t.gain && <p>{t.gain.math}.</p>}
              <p>
                <span className="tg-src">{estimate ? "Our estimate" : "Our inference"}</span>
                {estimate && ` From ${t.source.replace(/^Our estimate, from /, "")}.`}
              </p>
            </details>
            <div className="hf-foot">
              <AddButton item={tuneItem(a, t)} jobs={jobs} label="Add to my job list" where="tuneup" strong />
              <button type="button" className="hf-back-btn" onClick={onFlip} tabIndex={flipped ? 0 : -1}>
                ↺ Flip back
              </button>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}

export default function HouseAge({ rows, jobs }: Props) {
  const { parts, attention } = useMemo(() => houseAge(rows), [rows]);
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [at, setAt] = useState(0);
  const track$ = useRef<HTMLUListElement>(null);
  const seen = useRef(false);
  useEffect(() => {
    if (seen.current || !parts.length) return;
    seen.current = true;
    track("history_age_viewed", { attention, parts: parts.map((p) => `${p.part.key}:${p.status}`).join(",") });
  }, [parts, attention]);
  if (!parts.length) return null;
  const flip = (a: Aged) => {
    const next = new Set(flipped);
    const toBack = !next.has(a.part.key);
    if (toBack) next.add(a.part.key);
    else next.delete(a.part.key);
    setFlipped(next);
    if (toBack) track("history_age_tuneup_opened", { part: a.part.key, status: a.status, age: a.age, has_gain: !!tuneupFor(a)?.gain });
  };
  const go = (d: number) => {
    const el = track$.current;
    const card = el?.querySelector<HTMLElement>(".hf");
    if (!el || !card) return;
    el.scrollBy({ left: d * (card.offsetWidth + 14), behavior: "smooth" });
  };
  const onScroll = () => {
    const el = track$.current;
    const card = el?.querySelector<HTMLElement>(".hf");
    if (!el || !card) return;
    setAt(Math.min(parts.length - 1, Math.round(el.scrollLeft / (card.offsetWidth + 14))));
  };
  return (
    <section id="ages" className="ha" aria-labelledby="ha-h">
      <p className="eyebrow">How old is everything</p>
      <h2 id="ha-h">{ageHeadline(parts)}</h2>
      <p className="ha-sub">Dated from your home's own permits. Flip any card for the one service worth doing this year.</p>
      <div className="hc">
        <ul ref={track$} className="hc-track" onScroll={onScroll} aria-label="Parts of your house, most urgent first">
          {parts.map((a, i) => (
            <Card key={a.part.key} a={a} flipped={flipped.has(a.part.key)} onFlip={() => flip(a)} jobs={jobs} index={i} total={parts.length} />
          ))}
        </ul>
        <div className="hc-ctrl print:hidden">
          <button type="button" className="hc-arrow" aria-label="Previous card" disabled={at === 0} onClick={() => go(-1)}>
            ←
          </button>
          <div className="hc-dots" aria-hidden>
            {parts.map((a, i) => (
              <span key={a.part.key} className={`hc-dot ${a.status}${i === at ? " on" : ""}`} />
            ))}
          </div>
          <button type="button" className="hc-arrow" aria-label="Next card" disabled={at >= parts.length - 1} onClick={() => go(1)}>
            →
          </button>
        </div>
      </div>
      <p className="ha-foot">How long things last is a rule of thumb from home inspectors, not a reading of your house. <span className="tg-src">Our inference</span></p>
    </section>
  );
}

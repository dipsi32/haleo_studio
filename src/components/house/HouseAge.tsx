// "How old is everything?": each part of the house that wears out, drawn as two
// things everyone already knows how to read.
//   A battery: how much of its typical life is left. Green and full, amber and
//     draining, red and nearly empty. A dashed battery with a "?" when we can't
//     date it (never "fine").
//   A service sticker, like the oil-change sticker on a windshield: the one
//     tune-up worth doing this year, whatever the age, with the payoff in numbers
//     where it can be put in numbers (the math and the source one tap away).
// Every replacement and every tune-up goes on their job list (JobList), so it all
// reaches a contractor as one bigger job. Logic and wording: lib/houseAge.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import { ageHeadline, houseAge, STATUS_LABEL, tuneupFor, type Aged, type Tuneup } from "@/lib/houseAge";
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

/** The windshield sticker: what to do, and when. The payoff in numbers when there is one. */
function Sticker({ t, open, onClick }: { t: Tuneup; open: boolean; onClick: () => void }) {
  return (
    <button type="button" className="ha-sticker" aria-expanded={open} onClick={onClick}>
      <span className="ha-sticker-k">Next service</span>
      <b>{t.title}</b>
      <span className="ha-sticker-when">{t.when}</span>
      {t.gain && <span className="ha-sticker-gain">{t.gain.big}</span>}
      <span className="ha-sticker-more">{open ? "Close −" : "Why it pays +"}</span>
    </button>
  );
}

function TuneupPanel({ a, t, jobs }: { a: Aged; t: Tuneup; jobs: JobListApi }) {
  const estimate = t.source !== "Our inference";
  return (
    <div className="ha-tune">
      <p>{t.why}</p>
      {t.gain && (
        <div className="ha-gain">
          <b>{t.gain.big}</b>
          {t.gain.small && <span>{t.gain.small}</span>}
          <p className="ha-math">
            <span>The math:</span> {t.gain.math}.
          </p>
        </div>
      )}
      {t.extra && <p className="ha-extra">{t.extra}</p>}
      <p className="ha-tune-src">
        <span className="tg-src">{estimate ? "Our estimate" : "Our inference"}</span>
        {estimate && <span> From {t.source.replace(/^Our estimate, from /, "")}.</span>}
      </p>
      <AddButton item={tuneItem(a, t)} jobs={jobs} label={`Add this to my job list`} where="tuneup" strong />
      <p className="ha-tune-why">A tune-up rides along with bigger work: the crew's already there.</p>
    </div>
  );
}

function PartRow({ a, open, onOpen, jobs }: { a: Aged; open: boolean; onOpen: () => void; jobs: JobListApi }) {
  // Replacing is the question only for what's past or near its end. Everything else gets just its sticker.
  const act = a.status === "past" || a.status === "due";
  const t = tuneupFor(a);
  return (
    <li className={`ha-row ${a.status}`}>
      <Battery a={a} />
      <div className="ha-body">
        <div className="ha-top">
          <h3>{a.part.name}</h3>
          <span className={`ha-pill ${a.status}`}>{STATUS_LABEL[a.status]}</span>
        </div>
        <p className="ha-line">
          {a.line}
          {a.what && <span className="ha-what">· {a.what}</span>}
          {a.year !== null && <span className="tg-src">Public record</span>}
        </p>
        <p className="ha-next">
          {a.next} <span className="tg-src">Our inference</span>
        </p>
        {a.lifeNote && a.year !== null && <p className="ha-note">That range is for {a.lifeNote}.</p>}
        {a.noFinal && <p className="ha-flag">That permit never got a final sign-off. It's below, and a contractor can close it out on the same visit.</p>}

        <div className="ha-acts">
          {act && <AddButton item={replaceItem(a)} jobs={jobs} label="Add the replacement to my job list" where={`age_${a.status}`} strong />}
          {t && <Sticker t={t} open={open} onClick={onOpen} />}
        </div>
        {open && t && <TuneupPanel a={a} t={t} jobs={jobs} />}
      </div>
    </li>
  );
}

export default function HouseAge({ rows, jobs }: Props) {
  const { parts, attention } = useMemo(() => houseAge(rows), [rows]);
  const [open, setOpen] = useState<string | null>(null);
  const seen = useRef(false);
  useEffect(() => {
    if (seen.current || !parts.length) return;
    seen.current = true;
    track("history_age_viewed", { attention, parts: parts.map((p) => `${p.part.key}:${p.status}`).join(",") });
  }, [parts, attention]);
  if (!parts.length) return null;
  const toggle = (a: Aged) => {
    const same = open === a.part.key;
    setOpen(same ? null : a.part.key);
    if (!same) track("history_age_tuneup_opened", { part: a.part.key, status: a.status, age: a.age, has_gain: !!tuneupFor(a)?.gain });
  };
  return (
    <section className="ha" aria-labelledby="ha-h">
      <p className="eyebrow">How old is everything</p>
      <h2 id="ha-h">{ageHeadline(parts)}</h2>
      <p className="ha-sub">The battery is how much of its typical life is left, dated from your home's own permits. The sticker is the one thing worth doing this year, even for the young ones.</p>
      <ul className="ha-key" aria-label="What the colours mean">
        <li className="past">Past its typical life</li>
        <li className="due">Last stretch</li>
        <li className="unknown">Can't date it</li>
        <li className="ok">Years left</li>
      </ul>
      <ul className="ha-list">
        {parts.map((a) => (
          <PartRow key={a.part.key} a={a} open={open === a.part.key} onOpen={() => toggle(a)} jobs={jobs} />
        ))}
      </ul>
      <p className="ha-foot">How long things last is a rule of thumb from home inspectors, not a reading of your house.</p>
    </section>
  );
}

// "How old is everything?": each part of the house that wears out, drawn as two
// things everyone already knows how to read.
//   A battery: how much of its typical life is left. Green and full, amber and
//     draining, red and nearly empty. A dashed battery with a "?" when we can't
//     date it (never "fine").
//   A service sticker, like the oil-change sticker on a windshield: the one
//     tune-up worth doing this year, whatever the age, with the payoff in numbers
//     where it can be put in numbers (the math and the source one tap away).
// Every replacement and every tune-up opens the crews in their ZIP who've pulled
// permits for that exact work. Logic and wording: lib/houseAge.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import { ageHeadline, houseAge, proLine, prosFor, STATUS_LABEL, tuneupFor, type Aged, type Tuneup } from "@/lib/houseAge";
import { findUrl } from "@/lib/findFlow";
import { useAreaContractors } from "@/lib/useAreaData";

type Props = { rows: RecordRow[]; street: string; zip: string };
type Area = ReturnType<typeof useAreaContractors>;
type Mode = "replace" | "tune";
type Open = { key: string; mode: Mode } | null;

const an = (w: string) => (/^(a|e|i|o|u|hvac)/i.test(w) ? `an ${w}` : `a ${w}`);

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

function Pros({ a, street, zip, area, mode }: { a: Aged; street: string; zip: string; area: Area; mode: Mode }) {
  const list = useMemo(() => prosFor(area.crews, a.part, street, 3), [area.crews, a.part, street]);
  const loading = area.status === "idle" || area.status === "loading";
  return (
    <div className="ha-pros">
      <p className="ha-pros-h">
        Who's pulled {a.part.name.toLowerCase()} permits in {zip} <span className="tg-src">Public record</span>
      </p>
      {loading ? (
        <p className="ha-pros-note">Reading every permit in {zip} from the city. The first look at a ZIP can take a minute.</p>
      ) : !list.length ? (
        <p className="ha-pros-note">
          {area.status === "growing" ? `Still reading ${zip}. This fills in when it lands.` : `No one has pulled ${a.part.name.toLowerCase()} permits in ${zip} in the records we hold yet. We won't pad the list.`}
        </p>
      ) : (
        <ul>
          {list.map((c) => (
            <li key={c.id}>
              <Link to={`/contractors/${c.id}`} onClick={() => track("history_age_pro_clicked", { part: a.part.key, status: a.status, on_street: c.mine, mode })}>
                <b>{c.name}</b>
                <span>
                  {proLine(c, a.part, zip)}
                  {c.mine && <em> · worked on your street</em>}
                </span>
                <span className="ha-go" aria-hidden>
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {a.part.job === "roof" && mode === "replace" && (
        <Link className="tg-btn ha-quotes" to={findUrl({ street, zip, job: "roof" })} onClick={() => track("history_age_quotes_clicked", { part: a.part.key, status: a.status })}>
          Get roof quotes <span className="tg-ico" aria-hidden>→</span>
        </Link>
      )}
      <p className="ha-pros-note">Counted from the city's permits, their latest work first. Haleo doesn't rate or vet anyone; their record is theirs to show.</p>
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
      <span className="ha-sticker-more">{open ? "Close −" : "Why, and who does it +"}</span>
    </button>
  );
}

function TuneupPanel({ a, t, street, zip, area }: { a: Aged; t: Tuneup; street: string; zip: string; area: Area }) {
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
      <Pros a={a} street={street} zip={zip} area={area} mode="tune" />
    </div>
  );
}

function PartRow({ a, open, onOpen, street, zip, area }: { a: Aged; open: Open; onOpen: (mode: Mode) => void; street: string; zip: string; area: Area }) {
  // Replacing is the question only for what's past or near its end. Everything else gets just its sticker.
  const act = a.status === "past" || a.status === "due";
  const t = tuneupFor(a);
  const mine = open?.key === a.part.key ? open.mode : null;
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
        {a.noFinal && <p className="ha-flag">That permit never got a final sign-off. It's below, with what to do about it.</p>}

        <div className="ha-acts">
          {act && (
            <button type="button" className={`ha-cta ${a.status}`} aria-expanded={mine === "replace"} onClick={() => onOpen("replace")}>
              {`Find ${an(a.part.trade)} who's done this, near you`}
              <span aria-hidden>{mine === "replace" ? "−" : "→"}</span>
            </button>
          )}
          {t && <Sticker t={t} open={mine === "tune"} onClick={() => onOpen("tune")} />}
        </div>
        {mine === "replace" && <Pros a={a} street={street} zip={zip} area={area} mode="replace" />}
        {mine === "tune" && t && <TuneupPanel a={a} t={t} street={street} zip={zip} area={area} />}
      </div>
    </li>
  );
}

export default function HouseAge({ rows, street, zip }: Props) {
  const { parts, attention } = useMemo(() => houseAge(rows), [rows]);
  const [open, setOpen] = useState<Open>(null);
  const [asked, setAsked] = useState(false);
  const area = useAreaContractors(zip, asked);
  const seen = useRef(false);
  useEffect(() => {
    if (seen.current || !parts.length) return;
    seen.current = true;
    track("history_age_viewed", { attention, parts: parts.map((p) => `${p.part.key}:${p.status}`).join(",") });
  }, [parts, attention]);
  if (!parts.length) return null;
  const choose = (a: Aged, mode: Mode) => {
    const same = open?.key === a.part.key && open.mode === mode;
    setOpen(same ? null : { key: a.part.key, mode });
    if (same) return;
    setAsked(true);
    if (mode === "replace") track("history_age_pros_opened", { part: a.part.key, status: a.status, age: a.age });
    else track("history_age_tuneup_opened", { part: a.part.key, status: a.status, age: a.age, has_gain: !!tuneupFor(a)?.gain });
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
          <PartRow key={a.part.key} a={a} open={open} onOpen={(m) => choose(a, m)} street={street} zip={zip} area={area} />
        ))}
      </ul>
      <p className="ha-foot">How long things last is a rule of thumb from home inspectors, not a reading of your house.</p>
    </section>
  );
}

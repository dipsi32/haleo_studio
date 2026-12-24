// "How old is everything?": each part of the house that wears out, how old it is by
// its own permits, against a typical lifespan. Red is past it, amber is in its last
// stretch, grey is "we can't date it" (never "fine"), green has years left. Every part
// worth acting on opens the crews in their ZIP who've pulled permits for that exact
// work. Logic and wording: lib/houseAge.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import { ageHeadline, houseAge, proLine, prosFor, STATUS_LABEL, type Aged } from "@/lib/houseAge";
import { findUrl } from "@/lib/findFlow";
import { useAreaContractors } from "@/lib/useAreaData";

type Props = { rows: RecordRow[]; street: string; zip: string };

const an = (w: string) => (/^(a|e|i|o|u|hvac)/i.test(w) ? `an ${w}` : `a ${w}`);

/** Where the age sits against the typical life: the band is the range most last, the dot is this one. */
function LifeBar({ a }: { a: Aged }) {
  const [lo, hi] = a.life;
  const max = Math.max(Math.round(hi * 1.5), (a.age ?? 0) + 3);
  const pct = (n: number) => `${Math.min(100, (n / max) * 100)}%`;
  return (
    <div className="ha-bar" aria-hidden>
      <span className="ha-bar-band" style={{ left: pct(lo), width: `calc(${pct(hi)} - ${pct(lo)})` }} />
      <span className="ha-bar-past" style={{ left: pct(hi) }} />
      <span className="ha-bar-dot" style={{ left: pct(a.age ?? 0) }} />
      <span className="ha-bar-lab" style={{ left: `calc((${pct(lo)} + ${pct(hi)}) / 2)` }}>
        Most last {lo}–{hi} yrs
      </span>
    </div>
  );
}

function Pros({ a, street, zip, crews, status }: { a: Aged; street: string; zip: string; crews: ReturnType<typeof useAreaContractors>["crews"]; status: string }) {
  const list = useMemo(() => prosFor(crews, a.part, street, 3), [crews, a.part, street]);
  const loading = status === "idle" || status === "loading";
  return (
    <div className="ha-pros">
      <p className="ha-pros-h">
        Who's pulled {a.part.name.toLowerCase()} permits in {zip} <span className="tg-src">Public record</span>
      </p>
      {loading ? (
        <p className="ha-pros-note">Reading every permit in {zip} from the city. The first look at a ZIP can take a minute.</p>
      ) : !list.length ? (
        <p className="ha-pros-note">
          {status === "growing" ? `Still reading ${zip}. This fills in when it lands.` : `No one has pulled ${a.part.name.toLowerCase()} permits in ${zip} in the records we hold yet. We won't pad the list.`}
        </p>
      ) : (
        <ul>
          {list.map((c) => (
            <li key={c.id}>
              <Link
                to={`/contractors/${c.id}`}
                onClick={() => track("history_age_pro_clicked", { part: a.part.key, status: a.status, on_street: c.mine })}
              >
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
      {a.part.job === "roof" && (
        <Link className="tg-btn ha-quotes" to={findUrl({ street, zip, job: "roof" })} onClick={() => track("history_age_quotes_clicked", { part: a.part.key, status: a.status })}>
          Get roof quotes <span className="tg-ico" aria-hidden>→</span>
        </Link>
      )}
      <p className="ha-pros-note">Counted from the city's permits, their latest work first. Haleo doesn't rate or vet anyone; their record is theirs to show.</p>
    </div>
  );
}

function PartRow({ a, open, onToggle, street, zip, area }: { a: Aged; open: boolean; onToggle: () => void; street: string; zip: string; area: ReturnType<typeof useAreaContractors> }) {
  const act = a.status !== "ok";
  return (
    <li className={`ha-row ${a.status}`}>
      <div className="ha-top">
        <h3>{a.part.name}</h3>
        <span className={`ha-pill ${a.status}`}>{STATUS_LABEL[a.status]}</span>
      </div>
      <p className="ha-line">
        {a.line}
        {a.what && <span className="ha-what">· {a.what}</span>}
        {a.year !== null && <span className="tg-src">Public record</span>}
      </p>
      {a.year !== null && <LifeBar a={a} />}
      <p className="ha-next">
        {a.next} <span className="tg-src">Our inference</span>
      </p>
      {a.lifeNote && a.year !== null && <p className="ha-note">That range is for {a.lifeNote}.</p>}
      {a.noFinal && <p className="ha-flag">That permit never got a final sign-off. It's below, with what to do about it.</p>}
      {act && (
        <button type="button" className={`ha-cta ${a.status}`} aria-expanded={open} onClick={onToggle}>
          {a.status === "unknown" ? `Who can check it: ${a.part.trade}s near you` : `Find ${an(a.part.trade)} who's done this, near you`}
          <span aria-hidden>{open ? "−" : "→"}</span>
        </button>
      )}
      {act && open && <Pros a={a} street={street} zip={zip} crews={area.crews} status={area.status} />}
    </li>
  );
}

export default function HouseAge({ rows, street, zip }: Props) {
  const { parts, attention } = useMemo(() => houseAge(rows), [rows]);
  const [open, setOpen] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const area = useAreaContractors(zip, asked);
  const seen = useRef(false);
  useEffect(() => {
    if (seen.current || !parts.length) return;
    seen.current = true;
    track("history_age_viewed", { attention, parts: parts.map((p) => `${p.part.key}:${p.status}`).join(",") });
  }, [parts, attention]);
  if (!parts.length) return null;
  const toggle = (a: Aged) => {
    const next = open === a.part.key ? null : a.part.key;
    setOpen(next);
    if (next) {
      setAsked(true);
      track("history_age_pros_opened", { part: a.part.key, status: a.status, age: a.age });
    }
  };
  return (
    <section className="ha" aria-labelledby="ha-h">
      <p className="eyebrow">How old is everything</p>
      <h2 id="ha-h">{ageHeadline(parts)}</h2>
      <p className="ha-sub">Dated from your home's own permits. How long things last is a rule of thumb from home inspectors, not a reading of your house.</p>
      <ul className="ha-key" aria-label="What the colours mean">
        <li className="past">Past its typical life</li>
        <li className="due">Last stretch</li>
        <li className="unknown">Can't date it</li>
        <li className="ok">Years left</li>
      </ul>
      <ul className="ha-list">
        {parts.map((a) => (
          <PartRow key={a.part.key} a={a} open={open === a.part.key} onToggle={() => toggle(a)} street={street} zip={zip} area={area} />
        ))}
      </ul>
    </section>
  );
}

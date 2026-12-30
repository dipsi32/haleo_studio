// The permit history, first, because it's what they came for. Read as loose ends: a permit
// is a loop the city opens and an inspector closes. Each one carries a ring, whole when it
// was closed out, with a gap where it was left open (red when it touches walls, wiring, roof,
// gas or sewer). The tally counts them and filters the list; "How we read this" holds the
// explanation, one tap away. Loose ends carry what to do right there (Closeout). The PDF
// prints every permit with every detail open.
// Logic: lib/permitStamp.ts.
import { useMemo, useState } from "react";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import { plainScope, triage } from "@/lib/homeTriage";
import { groupOf, stampLead, stampOf, tallyOf, type Group, type Stamp } from "@/lib/permitStamp";
import type { JobListApi } from "@/lib/useJobList";
import { Closeout } from "./HomeTriage";
import { PermitDetail } from "./HistoryRows";

type Props = { rows: RecordRow[]; place: string; jobs?: JobListApi };

const FOLD = 8;
/** A permit's loop: whole when closed out, with a gap where it was left open. */
function Ring({ kind }: { kind: Stamp["kind"] }) {
  const C = 2 * Math.PI * 10;
  const dash = kind === "first" || kind === "close" ? `${C * 0.72} ${C * 0.28}` : kind === "none" ? "2.5 3.5" : kind === "underway" ? `${C * 0.45} ${C}` : undefined;
  return (
    <svg className={`st-ring ${kind}`} viewBox="0 0 28 28" width="28" height="28" aria-hidden>
      <circle cx="14" cy="14" r="10" className="st-track" />
      <circle cx="14" cy="14" r="10" className="st-arc" strokeDasharray={dash} transform="rotate(-90 14 14)" />
      {kind === "sealed" && <path d="M9.5 14.3l3 3 6-6.3" className="st-tick" />}
    </svg>
  );
}

function Row({ r, place, jobs, hide }: { r: RecordRow; place: string; jobs?: JobListApi; hide: boolean }) {
  const [open, setOpen] = useState(false);
  const s = stampOf(r);
  const needs = groupOf(s.kind) === "attention";
  return (
    <li className={`pt-row st-${s.kind}${hide ? " hidden print:block" : ""}`}>
      <button
        type="button"
        className="pt-head"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          if (!open) track("history_permit_opened", { permit: r.permit, year: r.year, loose: needs, stamp: s.kind });
        }}
      >
        <Ring kind={s.kind} />
        <span className="pt-yr">{r.year ?? "—"}</span>
        <span className="pt-what">{plainScope(r)}</span>
        <span className="pt-pill">
          {s.kind === "sealed" ? (
            <b>{s.city}</b>
          ) : (
            <>
              <b>{s.label}</b>
              <small>{s.city}</small>
            </>
          )}
        </span>
        <span className="pt-chev" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      <div className={`pt-detail${open ? "" : " hidden print:block"}`}>
        <PermitDetail x={r} />
      </div>
      {needs && <Closeout r={r} place={place} jobs={jobs} />}
    </li>
  );
}

type Filter = "all" | Group;

export default function PermitTimeline({ rows, place, jobs }: Props) {
  const t = useMemo(() => triage(rows), [rows]);
  const tally = useMemo(() => tallyOf(rows), [rows]);
  const [filter, setFilter] = useState<Filter>("all");
  const [all, setAll] = useState(false);
  const [how, setHow] = useState(false);
  const years = rows.map((r) => r.year).filter((y): y is number => !!y);
  const first = years.length ? Math.min(...years) : null;
  const missing = tally.first + tally.close;
  const rest = tally.underway + tally.none + tally.record;

  const inFilter = (r: RecordRow) => filter === "all" || groupOf(stampOf(r).kind) === filter;
  // Past the fold, only what still needs something stays on screen; the rest is one tap away, and always in the PDF.
  const shown = (r: RecordRow, i: number) => inFilter(r) && (filter !== "all" || all || i < FOLD || groupOf(stampOf(r).kind) === "attention");
  const hidden = filter === "all" ? rows.filter((r, i) => !shown(r, i)).length : 0;
  const pick = (f: Filter) => {
    const next = filter === f ? "all" : f;
    setFilter(next);
    track("history_stamps_filtered", { filter: next, missing, sealed: tally.sealed });
  };

  // The tally's bar: each kind's share of the file, in the order they matter.
  const bar = (["first", "close", "sealed", "underway", "record", "none"] as const).filter((k) => tally[k] > 0);

  return (
    <section id="permits" className="pt" aria-labelledby="pt-h">
      <p className="eyebrow">Permit history</p>
      <h2 id="pt-h">
        {rows.length === 1 ? "One permit" : `${rows.length} permits`}
        {first ? <span className="pt-h-soft">, back to {first}</span> : null}
      </h2>
      <p className="pt-sub">
        {stampLead(rows)}{" "}
        <button type="button" className={`st-how${how ? " on" : ""}`} aria-expanded={how} onClick={() => setHow(!how)}>
          How we read this
        </button>
      </p>
      {how && (
        <dl className="st-legend">
          <div>
            <dt><Ring kind="sealed" /> Closed out</dt>
            <dd>An inspector signed off the finished work.</dd>
          </div>
          <div>
            <dt><Ring kind="close" /> Loose end</dt>
            <dd>The permit ran out before its final inspection. Usually paperwork; the file can't say.</dd>
          </div>
          <div>
            <dt><Ring kind="first" /> Tie up first</dt>
            <dd>A loose end on walls, wiring, the roof, or gas and sewer lines. <span className="tg-src">Our read</span></dd>
          </div>
          <p className="st-legend-foot">
            Every date and status is from the city's file. <span className="tg-src">Public record</span> Tying one up takes a licensed contractor: ask about it alone, or add it to your job list.
          </p>
        </dl>
      )}

      {/* The tally: the stamps at a glance, and a filter for the list. */}
      <div className="st-tally print:hidden">
        <div className="st-bar" aria-hidden>
          {bar.map((k) => (
            <span key={k} className={`st-seg ${k}`} style={{ flexGrow: tally[k] }} />
          ))}
        </div>
        <div className="st-chips" role="group" aria-label="Show permits by where they stand">
          {missing > 0 && (
            <button type="button" className={`st-chip attention${filter === "attention" ? " on" : ""}`} aria-pressed={filter === "attention"} onClick={() => pick("attention")}>
              <Ring kind={tally.first ? "first" : "close"} />
              <span>
                <b>{missing}</b> {missing === 1 ? "loose end" : "loose ends"}
                <small>{tally.first > 0 ? `${tally.first} to tie up first` : "Worth tying up"}</small>
              </span>
            </button>
          )}
          {tally.sealed > 0 && (
            <button type="button" className={`st-chip sealed${filter === "sealed" ? " on" : ""}`} aria-pressed={filter === "sealed"} onClick={() => pick("sealed")}>
              <Ring kind="sealed" />
              <span>
                <b>{tally.sealed}</b> closed out
                <small>Signed off, nothing to do</small>
              </span>
            </button>
          )}
          {rest > 0 && (
            <button type="button" className={`st-chip rest${filter === "rest" ? " on" : ""}`} aria-pressed={filter === "rest"} onClick={() => pick("rest")}>
              <Ring kind="none" />
              <span>
                <b>{rest}</b> {rest === 1 ? "other" : "others"}
                <small>
                  {[tally.underway && `${tally.underway} underway`, tally.none && `${tally.none} cancelled`, tally.record && `${tally.record} closed, older`].filter(Boolean).join(" · ")}
                </small>
              </span>
            </button>
          )}
        </div>
        {filter !== "all" && (
          <button type="button" className="st-all" onClick={() => pick(filter)}>
            Show all {rows.length}
          </button>
        )}
      </div>

      {filter === "all" &&
        t.patterns.map((p) => (
          <p className="tg-notice" key={p}>
            <span className="tg-notice-tag">Haleo noticed</span>
            {p}
          </p>
        ))}
      <ol className="pt-list">
        {rows.map((r, i) => (
          <Row key={`${r.permit}-${i}`} r={r} place={place} jobs={jobs} hide={!shown(r, i)} />
        ))}
      </ol>
      {hidden > 0 && (
        <button type="button" className="pt-more print:hidden" onClick={() => setAll(true)}>
          Show the other {hidden} {hidden === 1 ? "permit" : "permits"}
        </button>
      )}
    </section>
  );
}

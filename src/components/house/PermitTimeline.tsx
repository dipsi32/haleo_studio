// The permit history, first, because it's what they came for. Read as the city's stamp:
// when an inspector signs off finished work, the permit gets its final stamp. Each permit
// carries a stamp mark (signed off, or missing, graded by what the work touches), the tally
// at the top counts them and filters the list, and the ones missing a stamp carry what to
// do about them right there (Closeout). The PDF prints every permit with every detail open.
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
const MARK: Record<Stamp["kind"], string> = { first: "!", close: "!", sealed: "✓", underway: "…", none: "–", record: "" };

/** The stamp itself: an inked seal when signed off, an empty dashed ring where one is missing. */
function StampMark({ s }: { s: Stamp }) {
  return (
    <span className={`st-mark ${s.kind}`} aria-hidden>
      {MARK[s.kind]}
    </span>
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
        <StampMark s={s} />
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
        {missing > 0 && (
          <>
            Closing one out takes a licensed contractor: ask about one on its own, or <b>add it to your job list</b>.{" "}
          </>
        )}
        <span className="tg-src">Public record</span>
      </p>

      {/* The tally: the stamps at a glance, and a filter for the list. */}
      <div className="st-tally print:hidden">
        <div className="st-bar" aria-hidden>
          {bar.map((k) => (
            <span key={k} className={`st-seg ${k}`} style={{ flexGrow: tally[k] }} />
          ))}
        </div>
        <div className="st-chips" role="group" aria-label="Show permits by their stamp">
          {missing > 0 && (
            <button type="button" className={`st-chip attention${filter === "attention" ? " on" : ""}`} aria-pressed={filter === "attention"} onClick={() => pick("attention")}>
              <StampMark s={stampOf(rows.find((r) => groupOf(stampOf(r).kind) === "attention")!)} />
              <span>
                <b>{missing}</b> never got the final stamp
                <small>
                  {tally.first > 0 && `${tally.first} to look at first`}
                  {tally.first > 0 && tally.close > 0 && " · "}
                  {tally.close > 0 && `${tally.close} worth closing out`}
                </small>
              </span>
            </button>
          )}
          {tally.sealed > 0 && (
            <button type="button" className={`st-chip sealed${filter === "sealed" ? " on" : ""}`} aria-pressed={filter === "sealed"} onClick={() => pick("sealed")}>
              <span className="st-mark sealed" aria-hidden>✓</span>
              <span>
                <b>{tally.sealed}</b> signed off
                <small>Nothing to do</small>
              </span>
            </button>
          )}
          {rest > 0 && (
            <button type="button" className={`st-chip rest${filter === "rest" ? " on" : ""}`} aria-pressed={filter === "rest"} onClick={() => pick("rest")}>
              <span className="st-mark none" aria-hidden>–</span>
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
      <p className="st-key print:hidden">
        <span className="tg-src">Our read</span> "Look at this first" is work that changed walls or layout, wiring, the roof, or gas and sewer lines; the rest is "worth closing out". Neither means the work is unsafe, only that the city's file never got its final sign-off.
      </p>
    </section>
  );
}

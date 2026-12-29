// The permit history, first, because it's what they came for: every permit newest first,
// one line each, the city's full detail one tap down. Permits with no final sign-off stand
// out on the line, with what to do about them right there (Closeout). The PDF prints every
// permit with every detail open.
import { useMemo, useState } from "react";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import { isLoose, plainScope, standing, triage } from "@/lib/homeTriage";
import type { JobListApi } from "@/lib/useJobList";
import { Closeout } from "./HomeTriage";
import { PermitDetail } from "./HistoryRows";

type Props = { rows: RecordRow[]; place: string; jobs?: JobListApi };

const FOLD = 8;

function Row({ r, place, jobs, hide }: { r: RecordRow; place: string; jobs?: JobListApi; hide: boolean }) {
  const [open, setOpen] = useState(false);
  const loose = isLoose(r);
  const done = r.state === "finaled";
  return (
    <li className={`pt-row${loose ? " loose" : ""}${done ? " done" : ""}${hide ? " hidden print:block" : ""}`}>
      <span className="pt-dot" aria-hidden />
      <button
        type="button"
        className="pt-head"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          if (!open) track("history_permit_opened", { permit: r.permit, year: r.year, loose });
        }}
      >
        <span className="pt-yr">{r.year ?? "—"}</span>
        <span className="pt-what">{plainScope(r)}</span>
        <span className={`pt-pill${loose ? " hmm" : done ? " ok" : ""}`}>{loose ? standing(r) : done ? "Signed off" : r.stateLabel}</span>
        <span className="pt-chev" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      <div className={`pt-detail${open ? "" : " hidden print:block"}`}>
        <PermitDetail x={r} />
      </div>
      {loose && <Closeout r={r} place={place} jobs={jobs} />}
    </li>
  );
}

export default function PermitTimeline({ rows, place, jobs }: Props) {
  const t = useMemo(() => triage(rows), [rows]);
  const [all, setAll] = useState(false);
  const loose = rows.filter(isLoose).length;
  const years = rows.map((r) => r.year).filter((y): y is number => !!y);
  const first = years.length ? Math.min(...years) : null;
  // Past the fold, only what still needs something stays on screen; the rest is one tap away, and always in the PDF.
  const shown = (r: RecordRow, i: number) => all || i < FOLD || isLoose(r);
  const hidden = rows.filter((r, i) => !shown(r, i)).length;
  return (
    <section id="permits" className="pt" aria-labelledby="pt-h">
      <p className="eyebrow">Permit history</p>
      <h2 id="pt-h">
        {rows.length === 1 ? "One permit" : `${rows.length} permits`}
        {first ? <span className="pt-h-soft">, back to {first}</span> : null}
      </h2>
      <p className="pt-sub">
        {loose ? (
          <>
            {loose === 1 ? "One never got" : `${loose} never got`} a final sign-off, marked below. Each needs a licensed contractor: ask about one on its own, or{" "}
            <b>bundle it with your other jobs</b>, so one trip is worth a good crew's time and you get one price for all of it.{" "}
          </>
        ) : (
          rows.every((r) => r.state === "finaled" || r.state === "cancelled")
            ? "Every one was signed off or cancelled. "
            : "None is marked expired or left open for years. Each shows where it stands. "
        )}
        Tap any permit for the city's full detail.{" "}
        <span className="tg-src">Public record</span>
      </p>
      {t.patterns.map((p) => (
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

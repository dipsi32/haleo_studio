// "Your job list": everything worth a contractor's visit, gathered from the age card
// and the open permits, sent as one bigger job. The crews shown are the ones in the
// ZIP who've pulled permits for the most of it; the request goes out through the same
// sheet as every other quote request (QuoteRequest), one message listing every job.
// A slim bar follows them down the page once the list has something on it.
// Logic: lib/jobList.ts. State: lib/useJobList.ts.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { track } from "@/lib/analytics";
import { streetOf } from "@/lib/areaContractors";
import { homeKey } from "@/lib/billing";
import { askFor, bundleNote, coverLine, crewsForList, defaultPicks, listTitle, oneCrew } from "@/lib/jobList";
import type { Picked, SavedRequest } from "@/lib/quoteRequest";
import { useAreaContractors } from "@/lib/useAreaData";
import type { JobListApi } from "@/lib/useJobList";
import QuoteRequest from "./QuoteRequest";

type Props = { jobs: JobListApi; street: string; zip: string; onSharpen: () => void };

const KIND_TAG = { replace: "Replace", tune: "Tune-up", closeout: "Close out" } as const;

export default function JobList({ jobs, street, zip, onSharpen }: Props) {
  const { items } = jobs;
  const name = streetOf(street);
  const area = useAreaContractors(zip, items.length > 0);
  const crews = useMemo(() => crewsForList(area.crews, items, name, 5), [area.crews, items, name]);
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const chosen = picked ?? new Set(defaultPicks(crews).map((c) => c.crew.id));
  const toAsk: Picked[] = crews.filter((c) => chosen.has(c.crew.id)).map((c) => ({ id: c.crew.id, name: c.crew.name }));
  const [asking, setAsking] = useState(false);
  const [sent, setSent] = useState<SavedRequest | null>(null);
  const ref = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const loading = area.status === "idle" || area.status === "loading";
  const note = bundleNote(items, crews, zip);
  const together = oneCrew(crews, items);
  const hk = homeKey(street, zip);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => setInView(es.some((e) => e.isIntersecting)), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [items.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new list means a new pick of who fits it.
  const sig = items.map((i) => i.key).join("|");
  useEffect(() => {
    setPicked(null);
  }, [sig]);

  if (!items.length) return null;
  const toggle = (id: string) => {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setPicked(next);
  };

  return (
    <>
      <section ref={ref} id="job-list" className="jl" aria-labelledby="jl-h">
        <p className="eyebrow">Your job list</p>
        <h2 id="jl-h">{listTitle(items.length)}</h2>
        <p className="jl-sub">
          {note ?? "Add anything from the age card or the permits above, and we'll find who's done it."}
        </p>

        <ul className="jl-items">
          {items.map((i) => (
            <li key={i.key} className={i.kind}>
              <span className={`jl-tag ${i.kind}`}>{KIND_TAG[i.kind]}</span>
              <span className="jl-what">
                <b>{i.title}</b>
                <span>{i.detail}</span>
              </span>
              <button type="button" className="jl-x" aria-label={`Take ${i.title} off the list`} onClick={() => jobs.remove(i.key)}>
                ×
              </button>
            </li>
          ))}
        </ul>

        <div className="jl-crews">
          <p className="jl-crews-h">
            Who's done the most of it in {zip} <span className="tg-src">Public record</span>
          </p>
          {loading ? (
            <p className="jl-note">Reading every permit in {zip} from the city. The first look at a ZIP can take a minute.</p>
          ) : !crews.length ? (
            <p className="jl-note">{area.status === "growing" ? `Still reading ${zip}. This fills in when it lands.` : `No one in ${zip} has permits for this work in the records we hold yet. We won't pad the list.`}</p>
          ) : (
            <ul>
              {crews.map((c) => (
                <li key={c.crew.id}>
                  <label className="jl-crew">
                    <input type="checkbox" checked={chosen.has(c.crew.id)} onChange={() => toggle(c.crew.id)} />
                    <span>
                      <b>{c.crew.name}</b>
                      <span className="jl-cover">
                        {coverLine(c, items.length)}
                        {c.mine && <em> · worked on your street</em>}
                      </span>
                    </span>
                  </label>
                  <Link className="jl-rec" to={`/contractors/${c.crew.id}`} onClick={() => track("history_joblist_crew_opened", { covers: c.covers.length, items: items.length, on_street: c.mine })}>
                    Their record ↗
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {crews.length > 0 && (
            <button
              type="button"
              className="tg-btn jl-go"
              disabled={!toAsk.length}
              onClick={() => {
                track("history_joblist_request_opened", { items: items.length, crews: toAsk.length, trades: new Set(items.map((i) => i.trade)).size, kinds: items.map((i) => i.kind).join(",") });
                setAsking(true);
              }}
            >
              {!toAsk.length ? "Pick who to ask" : together ? `Ask ${toAsk.length === 1 ? "them" : `these ${toAsk.length}`} for one quote on all of it` : `Ask ${toAsk.length === 1 ? "them" : `these ${toAsk.length}`}, each for their part`} <span className="tg-ico" aria-hidden>→</span>
            </button>
          )}
          {sent && sent.sent.length > 0 && (
            <p className="jl-sent" role="status">
              ✓ You asked {sent.sent.map((s) => s.name).join(", ")}. Replies come straight to you.
            </p>
          )}
          <p className="jl-note">Counted from the city's permits. Haleo doesn't rate or vet anyone; their record is theirs to show.</p>
        </div>
      </section>

      {!inView && (
        <button type="button" className="jl-bar print-hide" onClick={() => document.getElementById("job-list")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          <span className="jl-bar-n">{items.length}</span>
          <span className="jl-bar-t">
            <b>{items.length === 1 ? "1 job" : `${items.length} jobs`} on your list</b>
            <span>Find one crew for all of it</span>
          </span>
          <span aria-hidden>↓</span>
        </button>
      )}

      <QuoteRequest
        open={asking}
        onOpenChange={setAsking}
        homeKey={hk}
        picked={toAsk}
        job={items.length === 1 ? items[0].title.toLowerCase() : "a few jobs, done together"}
        street={name}
        zip={zip}
        record={null}
        listFor={(id) => askFor(crews.find((c) => c.crew.id === id), items)}
        onSent={setSent}
        onSharpen={() => {
          setAsking(false);
          onSharpen();
        }}
      />
    </>
  );
}

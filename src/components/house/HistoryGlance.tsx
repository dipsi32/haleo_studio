// The top of the home history, built to be taken in at a glance:
// 1. A map of what's below: one tile per section, each with its count and its one-line news,
//    tapping straight to it. The same map rides along as a slim sticky bar once the tiles
//    scroll away, so nobody misses a section halfway down a long page.
// 2. The house in small true facts (lib/homeStory.ts homeFacts), not paragraphs.
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import type { RecordRow } from "@/lib/homeRecord";
import { homeFacts } from "@/lib/homeStory";
import type { GroundRow } from "@/lib/houseReport";

export type MapTile = { id: string; n: string; label: string; news: string; tone?: "hmm" | "ok" | "quiet" };

type Props = {
  rows: RecordRow[];
  facts?: { label: string; value: string }[];
  ground?: GroundRow[];
  tiles: MapTile[];
};

const jump = (id: string, from: string) => {
  track("history_nav_clicked", { to: id, from });
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
};

export default function HistoryGlance({ rows, facts, ground, tiles }: Props) {
  const list = homeFacts({ rows, facts, ground });
  const mapRef = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  const [here, setHere] = useState<string | null>(null);

  // The sticky bar shows once the tiles have scrolled off the top.
  useEffect(() => {
    const el = mapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Which section they're in, for the bar.
  const ids = tiles.map((t) => t.id).join(",");
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const els = ids
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (es) => {
        const vis = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setHere(vis.target.id);
      },
      { rootMargin: "-120px 0px -55% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [ids]);

  return (
    <>
      <div ref={mapRef} className="gl-map print:hidden" role="navigation" aria-label="What's in your home history">
        <p className="gl-map-h">What's inside</p>
        <div className="gl-tiles">
          {tiles.map((t, i) => (
            <button key={t.id} type="button" className={`gl-tile ${t.tone ?? ""}`} onClick={() => jump(t.id, "tiles")}>
              <span className="gl-step">{i + 1}</span>
              <span className="gl-n">{t.n}</span>
              <span className="gl-label">{t.label}</span>
              <span className="gl-news">{t.news}</span>
              <span className="gl-go" aria-hidden>
                ↓
              </span>
            </button>
          ))}
        </div>
      </div>

      <section className="gl" aria-label="Your home at a glance">
        <p className="gl-facts-h">About the house</p>
        <dl className="gl-facts">
          {list.map((f) => (
            <div key={f.label} className="gl-fact">
              <dt>{f.label}</dt>
              <dd>
                {f.value}
                {f.note && <small>{f.note}</small>}
              </dd>
            </div>
          ))}
        </dl>
        <p className="gl-src">
          <span className="tg-src">Public record</span> City of San José permits and lot record{ground?.length ? ", state and federal hazard maps" : ""}.
        </p>
      </section>

      {past && (
        <nav className="gl-bar print:hidden" aria-label="Jump to a section">
          {tiles.map((t) => (
            <button key={t.id} type="button" className={`gl-chip ${t.tone ?? ""}`} aria-current={here === t.id ? "true" : undefined} onClick={() => jump(t.id, "bar")}>
              {t.label} <b>{t.n}</b>
            </button>
          ))}
        </nav>
      )}
    </>
  );
}

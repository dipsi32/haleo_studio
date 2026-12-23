// The top of the home history: the house in a few warm, true sentences, and its street
// from above, before a single permit. Words: lib/homeStory.ts.
import { useState } from "react";
import type { RecordRow } from "@/lib/homeRecord";
import type { GroundRow } from "@/lib/houseReport";
import type { RiskSignal } from "@/lib/homeData";
import { aerialUrl, homeStory } from "@/lib/homeStory";

type Props = { street: string; rows: RecordRow[]; facts?: { label: string; value: string }[]; ground?: GroundRow[]; signal: RiskSignal | null };

export default function HomeStory({ street, rows, facts, ground, signal }: Props) {
  const story = homeStory({ street, rows, facts, ground });
  const exact = !!signal?.lookup_succeeded && signal?.raw_response?.geocodeLevel !== "zip" && signal?.lat != null && signal?.lng != null;
  const [pic, setPic] = useState(true);
  return (
    <section className="hs" aria-labelledby="hs-h">
      {exact && pic && (
        <figure className="hs-sky">
          <img src={aerialUrl(signal!.lat!, signal!.lng!)} alt={`${street} and the streets around it, from above`} loading="eager" onError={() => setPic(false)} />
          <span className="hs-pin" aria-hidden />
          <figcaption>Your street from above · USGS imagery</figcaption>
        </figure>
      )}
      <h2 id="hs-h">{story.title}</h2>
      {story.paras.map((p) => (
        <p key={p}>{p}</p>
      ))}
      <p className="hs-src">
        <span className="tg-src">Public record</span> From {story.sources.join(", ")}.
      </p>
    </section>
  );
}

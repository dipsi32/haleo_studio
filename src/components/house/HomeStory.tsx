// The top of the home history: the house in a few warm, true sentences, before a
// single permit. How old everything is follows (HouseAge). Words: lib/homeStory.ts.
import type { RecordRow } from "@/lib/homeRecord";
import type { GroundRow } from "@/lib/houseReport";
import { homeStory } from "@/lib/homeStory";

type Props = { street: string; rows: RecordRow[]; facts?: { label: string; value: string }[]; ground?: GroundRow[] };

export default function HomeStory({ street, rows, facts, ground }: Props) {
  const story = homeStory({ street, rows, facts, ground });
  return (
    <section className="hs" aria-labelledby="hs-h">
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

// "Where you left off": on a return visit, what they did here last time, from the home's
// desk (lib/homeDesk.ts leftOff), in the page's own parts (a div, not a section: the page stylesheet pads every section): the section label, a hairline
// list with dates, and one way back in. Nothing on a first visit, or when they did nothing.
import { leftOff, type Desk } from "@/lib/homeDesk";

export default function LeftOff({ desk }: { desk: Desk }) {
  const l = leftOff(desk);
  if (!l) return null;
  return (
    <div role="region" className="mt-6 print:hidden" aria-labelledby="left-off-h">
      <p id="left-off-h" className="gl-map-h">
        Where you left off
      </p>
      <ul className="tg-list lo-list">
        {l.lines.map((x) => (
          <li key={x.text}>
            <span className="tg-yr lo-when">{x.when ?? ""}</span>
            <div className="tg-list-what">{x.text}</div>
          </li>
        ))}
      </ul>
      {l.next && (
        <a className="co-go lo-go" href={l.next.to}>
          {l.next.label} ↓
        </a>
      )}
    </div>
  );
}

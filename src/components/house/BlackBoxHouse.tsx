/**
 * /house in the homepage's look (home/landing.css, .hl): one address box, then the
 * permit pilot's first read (BlackBoxPeek), then one ask. Nothing else on the page.
 * House.tsx loads the record (useHomeData) and hands it in, so it's read once.
 */
import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStreetSuggest } from "@/hooks/useStreetSuggest";
import OutsideSanJose from "@/components/house/OutsideSanJose";
import BlackBoxPeek from "@/components/house/BlackBoxPeek";
import { track } from "@/lib/analytics";
import { blockUrl } from "@/lib/blockFeed";
import { HOUSE_PAGE } from "@/lib/blackBoxCopy";
import { houseReport } from "@/lib/houseReport";
import { houseUrl, looksLikeStreet } from "@/lib/houseLookup";
import { splitAddress } from "@/lib/landingCopy";
import type { Address } from "@/lib/intake";
import type { HomeData } from "@/lib/useHomeData";
import type { HouseAs } from "@/lib/homeIntent";
import "@/components/home/landing.css";

type Props = {
  street: string;
  zip: string;
  address: Address | undefined;
  home: HomeData;
  outside: { city: string | null; county: boolean } | null;
  as: HouseAs | null;
};

/** "5343 lenora ave" → "5343 Lenora Ave" */
const titled = (s: string) => s.toLowerCase().replace(/(^|\s)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());

export default function BlackBoxHouse({ street, zip, address, home, outside, as }: Props) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(street && zip ? `${street}, ${zip}` : street);
  const [nudge, setNudge] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const go = (st: string, z: string) => {
    if (!looksLikeStreet(st)) return setNudge(HOUSE_PAGE.needStreet);
    if (!/^\d{5}$/.test(z)) return setNudge(HOUSE_PAGE.needZip);
    setNudge(null);
    setEditing(false);
    track("house_lookup", { zip: z, from: "house" });
    navigate(`${houseUrl(st, z)}${as ? `&as=${as}` : ""}`);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { street: st, zip: z } = splitAddress(value);
    go(st, z || (st === street ? zip : ""));
  };
  // Picked from the city's own address list: exact, so straight to the house.
  const suggest = useStreetSuggest(
    value,
    (a) => {
      setValue(a.zip ? `${a.street}, ${a.zip}` : a.street);
      if (a.zip) go(a.street, a.zip);
      else input.current?.focus();
    },
    "house",
  );

  const r = useMemo(
    () => (address ? houseReport({ street, zip, signal: home.signal, parcel: home.parcel, inspections: home.inspections, reader: as === "buyer" ? "deal" : "owner" }) : null),
    [address, street, zip, home.signal, home.parcel, home.inspections, as],
  );
  const ready = !!address && (home.settled || !!(home.parcel && home.cityDone));
  const showAsk = !address || editing;

  return (
    <div className="hl">
      <header className="mini-head">
        <div className="mini-in">
          <Link className="wordmark" to="/">
            haleo<span>.</span>
          </Link>
          <p className="mini-tag">{HOUSE_PAGE.tag}</p>
        </div>
      </header>

      <main className="house-wrap">
        {showAsk ? (
          <div className="house-ask">
            <p className="eyebrow">{HOUSE_PAGE.askEyebrow}</p>
            <h1>
              {HOUSE_PAGE.askTitle} <em>{HOUSE_PAGE.askTurn}</em>
            </h1>
            <p className="hero-sub">{HOUSE_PAGE.askSub}</p>
            <form className="lookup" noValidate onSubmit={submit}>
              <div className="sugg">
                <input
                  ref={input}
                  className={nudge ? "nudge w-full" : "w-full"}
                  type="text"
                  autoComplete="off"
                  placeholder={HOUSE_PAGE.placeholder}
                  aria-label="Your address, with ZIP"
                  value={value}
                  {...suggest.inputProps}
                  onChange={(e) => {
                    setValue(e.target.value);
                    setNudge(null);
                  }}
                />
                {suggest.list}
              </div>
              <button className="btn" type="submit">
                {HOUSE_PAGE.button} <span className="arr">→</span>
              </button>
            </form>
            {nudge && <p className="nudge-line">{nudge}</p>}
          </div>
        ) : (
          <>
            <p className="eyebrow">{HOUSE_PAGE.eyebrow}</p>
            <h1 className="brief-h">{titled(street)}</h1>
            <p className="brief-sub">San José {zip}</p>
            {outside ? (
              <div className="mt-6">
                <OutsideSanJose street={street} zip={zip} city={outside.city} county={outside.county} why="zip" onRetry={() => setEditing(true)} />
              </div>
            ) : (
              <BlackBoxPeek street={street} zip={zip} rows={r?.rows ?? []} ready={ready} partial={!!r?.partial} />
            )}
            <div className="house-another">
              <button
                type="button"
                onClick={() => {
                  setValue("");
                  setEditing(true);
                  window.scrollTo({ top: 0 });
                  setTimeout(() => input.current?.focus(), 50);
                }}
              >
                {HOUSE_PAGE.another}
              </button>
              <Link className="house-block" to={blockUrl(street, zip, "house")} onClick={() => track("block_doorway_clicked", { door: "house", zip })}>
                What's being built around {titled(street).replace(/^\d+[A-Za-z]?\s+/, "")}? →
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

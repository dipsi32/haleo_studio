/**
 * Around the Block (/block): what's being built near you, from the city's permits.
 * Free, no sign-in, made to check like the weather: your street first, then what's new
 * this week, then the whole ZIP. Each item is a door into Haleo: the contractor's
 * profile, "thinking about one too?" into hiring, and your own house's story.
 * Logic: lib/blockFeed.ts. Data: the block-feed edge function. Docs: docs/around-the-block.md.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Wordmark from "@/components/Wordmark";
import { BlockEmailLink, JoinCard, JoinForm, LocalSpot } from "@/components/block/BlockJoin";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Bath,
  BatteryCharging,
  Car,
  Droplets,
  Fan,
  Flame,
  Hammer,
  Home,
  HousePlus,
  Plug,
  Share2,
  ShieldCheck,
  Sun,
  Warehouse,
  Wrench,
  Zap,
  Building2,
  Landmark,
  Grid2x2,
  UtensilsCrossed,
  Construction,
  TreeDeciduous,
  Signpost,
  MapPin,
  type LucideIcon,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useStreetSuggest } from "@/hooks/useStreetSuggest";
import { useContractorJump } from "@/components/house/ContractorJump";
import ThumbsFeedback from "@/components/feedback/ThumbsFeedback";
import { track } from "@/lib/analytics";
import { isSanJoseZip, looksLikeStreet, houseUrl } from "@/lib/houseLookup";
import { splitAddress } from "@/lib/landingCopy";
import { findUrl } from "@/lib/findFlow";
import { projectAskUrl } from "@/lib/projectScope";
import { BLOCK_NAME, blockUrl, findFor, freshness, headline, noun, shareText, viewOf, type BlockItem, type BlockKind, type NewsItem, type NewsKind } from "@/lib/blockFeed";
import "@/components/home/landing.css";
import "@/components/block/block.css";

const ICON: Record<BlockKind, LucideIcon> = {
  "water-heater": Droplets,
  roof: Home,
  solar: Sun,
  battery: BatteryCharging,
  electrical: Zap,
  ev: Car,
  "heat-pump": Fan,
  ac: Fan,
  furnace: Flame,
  plumbing: Wrench,
  sewer: Wrench,
  "kitchen-bath": Bath,
  remodel: Hammer,
  addition: HousePlus,
  adu: Warehouse,
  "new-home": Home,
  seismic: ShieldCheck,
  foundation: ShieldCheck,
  demolition: Hammer,
  other: Plug,
};

const SAVED = "haleo.block";
type Saved = { street: string; zip: string };
const readSaved = (): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED) ?? "null");
    return v && typeof v.zip === "string" ? v : null;
  } catch {
    return null;
  }
};

/** "lenora ave" → "Lenora Ave". */
const titled = (s: string) => s.toLowerCase().replace(/(^|\s)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());

export default function Block() {
  const [params] = useSearchParams();
  // The confirm and stop links in the emails.
  const confirm = params.get("confirm");
  const stop = params.get("stop");
  if (confirm) return <BlockEmailLink action="confirm" token={confirm} />;
  if (stop) return <BlockEmailLink action="stop" token={stop} />;
  return <BlockFeed />;
}

function BlockFeed() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const zip = (params.get("zip") ?? "").trim();
  const street = titled((params.get("street") ?? "").trim());
  /** Their own house, when they typed one: the doors to their story and to hiring need it. */
  const [home, setHome] = useState<string>(() => {
    const s = readSaved();
    return s && s.zip === zip && looksLikeStreet(s.street) ? s.street : "";
  });
  const ok = isSanJoseZip(zip);

  // Coming back with nothing in the link: straight to their block.
  useEffect(() => {
    if (zip) return;
    const s = readSaved();
    if (s) navigate(blockUrl(s.street, s.zip), { replace: true });
  }, [zip, navigate]);

  const [items, setItems] = useState<BlockItem[] | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!ok) return;
    let alive = true;
    setItems(null);
    setFailed(false);
    supabase.functions
      .invoke("block-feed", { body: { zip } })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error || !data?.ok) return setFailed(true);
        setItems(data.items as BlockItem[]);
        setNews((data.news as NewsItem[] | undefined) ?? []);
        setFetchedAt(data.fetchedAt ?? null);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, [ok, zip]);

  useEffect(() => {
    if (ok) track("block_viewed", { zip, has_street: !!street, from: params.get("from") ?? "direct" });
  }, [ok, zip, street, params]);

  const view = useMemo(() => (items ? viewOf(items, street) : null), [items, street]);
  const [kind, setKind] = useState<BlockKind | null>(null);
  const [more, setMore] = useState(12);
  const jump = useContractorJump({ from: "block", zip, street: street || null });

  const share = async () => {
    if (!view) return;
    const url = `${window.location.origin}${blockUrl(street, zip, "share")}`;
    const text = shareText(street, zip, view, news);
    try {
      if (navigator.share) {
        await navigator.share({ title: `${BLOCK_NAME} · ${street || zip}`, text, url });
        track("block_shared", { zip, how: "sheet" });
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setCopied(true);
        track("block_shared", { zip, how: "copy" });
      }
    } catch {
      /* they closed the sheet */
    }
  };
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2400);
    return () => clearTimeout(t);
  }, [copied]);

  if (!ok) return <BlockAsk onGo={(s, z) => { if (looksLikeStreet(s)) setHome(s); navigate(blockUrl(s, z)); }} />;

  const filtered = (list: BlockItem[]) => (kind ? list.filter((i) => i.kind === kind) : list);
  const rest = view ? filtered(view.rest) : [];
  const where = street || zip;

  return (
    <div className="hl">
      <header className="mini-head">
        <div className="mini-in">
          <Wordmark />
          <p className="mini-tag">{BLOCK_NAME.toLowerCase()}</p>
        </div>
      </header>
      <main className="blk">
        <p className="eyebrow">
          {BLOCK_NAME} · San José {zip}
        </p>
        <h1 className="blk-h">
          What's going on <em>around {street || zip}.</em>
        </h1>
        <p className="blk-sub">From the city's permits and planning files, in plain words. New ones show up as the city files them.</p>
        <StreetSwitch zip={zip} street={street} onGo={(s, z) => {
          if (looksLikeStreet(s)) setHome(s);
          navigate(blockUrl(s, z));
        }} />

        {!items && !failed && (
          <div className="blk-loading" aria-live="polite">
            <span className="blk-dot" /> Reading the city's permits for {zip}…
          </div>
        )}
        {failed && (
          <div className="blk-card blk-quiet">
            <b>The city's permit data is slow right now.</b>
            <p>Give it a minute and try again. Nothing's wrong on your end.</p>
            <button type="button" className="blk-btn" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        )}

        {view && (
          <>
            {news.length > 0 && (
              <section className="blk-news" aria-label={`The talk of ${zip}`}>
                <h2>The talk of {zip}</h2>
                <div className="blk-news-list">
                  {news.map((n, i) => (
                    <NewsCard key={`${n.kind}-${n.address ?? i}`} n={n} />
                  ))}
                </div>
              </section>
            )}

            <JoinCard zip={zip} street={street} from={params.get("from")} />

            <section className="blk-era" aria-label={`What ${zip} is building`}>
              <p className="blk-era-h">{headline(zip, view)}</p>
              <div className="blk-chips" role="group" aria-label="Show one kind">
                {view.tally.slice(0, 8).map((t) => {
                  const Icon = ICON[t.kind];
                  const on = kind === t.kind;
                  return (
                    <button
                      key={t.kind}
                      type="button"
                      className="blk-chip"
                      aria-pressed={on}
                      onClick={() => {
                        setKind(on ? null : t.kind);
                        setMore(12);
                        if (!on) track("block_kind_filtered", { zip, kind: t.kind });
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden /> {noun(t.kind, t.n)}
                    </button>
                  );
                })}
              </div>
            </section>

            {street && (
              <Section title={`On ${street}`} empty={kind ? `None of those on ${street} right now.` : `Nothing open on ${street} right now. Here's the rest of ${zip}.`} items={filtered(view.street)}>
                {(i) => <Item key={i.permit} i={i} zip={zip} home={home} jump={jump.open} />}
              </Section>
            )}

            <Doors zip={zip} street={street} home={home} />

            {filtered(view.week).length > 0 && (
              <Section title={`New this week in ${zip}`} items={filtered(view.week)}>
                {(i) => <Item key={i.permit} i={i} zip={zip} home={home} jump={jump.open} />}
              </Section>
            )}

            {rest.length > 0 && (
              <Section title={`Across ${zip}`} items={rest.slice(0, more)}>
                {(i) => <Item key={i.permit} i={i} zip={zip} home={home} jump={jump.open} />}
              </Section>
            )}
            {rest.length > more && (
              <button type="button" className="blk-more" onClick={() => setMore((n) => n + 24)}>
                Show more ({rest.length - more} left)
              </button>
            )}

            <LocalSpot zip={zip} />

            <ThumbsFeedback spot="block" prompt="Good to know what's going on nearby?" className="mt-8" />
            <p className="blk-foot">
              <span className="tg-src">Public record</span> From the City of San José's open permit data
              {fetchedAt ? `, read ${new Date(fetchedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : ""}. It lists
              permits that are open or being inspected; finished work drops off the city's feed. Never owner names. Haleo doesn't vet, endorse or rate anyone, and a sponsor never changes what the city's records say.
            </p>
          </>
        )}
      </main>

      {view && (
        <div className="blk-dock">
          <button type="button" className="btn" onClick={share}>
            <Share2 className="h-4 w-4" aria-hidden /> {copied ? "Copied. Paste it in the thread" : `Share what's up around ${where}`}
          </button>
        </div>
      )}
      {jump.element}
    </div>
  );
}

function Section({ title, empty, items, children }: { title: string; empty?: string; items: BlockItem[]; children: (i: BlockItem) => JSX.Element }) {
  return (
    <section className="blk-sec">
      <h2>{title}</h2>
      {items.length ? <div className="blk-list">{items.map(children)}</div> : empty ? <p className="blk-empty">{empty}</p> : null}
    </section>
  );
}

function Item({ i, zip, home, jump }: { i: BlockItem; zip: string; home: string; jump: (name: string) => void }) {
  const Icon = ICON[i.kind];
  const f = findFor(i.kind, i.label);
  const meToo = home ? findUrl({ street: home, zip, job: f.job, words: f.words }) : projectAskUrl(null, zip);
  return (
    <article className="blk-item">
      <span className={`blk-ico k-${i.kind}`} aria-hidden>
        <Icon className="h-5 w-5" />
      </span>
      <div className="blk-body">
        <p className="blk-what">{i.label}</p>
        <p className="blk-meta">
          {i.address} · {i.stage === "inspecting" ? "inspections underway" : freshness(i.issued)}
        </p>
        <div className="blk-acts">
          {i.contractor && (
            <button
              type="button"
              className="blk-link"
              onClick={() => {
                track("block_contractor_opened", { zip, kind: i.kind });
                jump(i.contractor as string);
              }}
            >
              {i.contractor} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
          <Link className="blk-link quiet" to={meToo} onClick={() => track("block_me_too", { zip, kind: i.kind, has_home: !!home })}>
            Thinking about one too?
          </Link>
        </div>
      </div>
    </article>
  );
}

/** The doors into Haleo, said once, between their street and the rest. Amber is Haleo. */
function Doors({ zip, street, home }: { zip: string; street: string; home: string }) {
  const doors = [
    home
      ? { k: "story", t: "Your own house's story", d: `Every permit on ${home}, in plain words. $4.99 per home.`, to: houseUrl(home, zip) }
      : { k: "story", t: "Your own house's story", d: "Every permit on your home, in plain words. $4.99 per home.", to: "/house" },
    { k: "hire", t: "Planning a project?", d: "We find who's done it near you, and help you hire well.", to: projectAskUrl(home || null, zip) },
    { k: "permit", t: "Waiting on a permit?", d: "Tell us the number. We'll watch it and tell you what's next.", to: "/permit-check" },
  ];
  return (
    <section className="blk-doors" aria-label="More from Haleo">
      {doors.map((d) => (
        <Link key={d.k} className="blk-door" to={d.to} onClick={() => track("block_doorway_clicked", { zip, door: d.k, has_street: !!street })}>
          <b>{d.t}</b>
          <span>{d.d}</span>
          <ArrowRight className="blk-door-go h-4 w-4" aria-hidden />
        </Link>
      ))}
    </section>
  );
}

/** No ZIP yet: one box, their address or just a ZIP. */
function BlockAsk({ onGo }: { onGo: (street: string, zip: string) => void }) {
  // Step two, once we know where: the morning note. Skippable.
  const [picked, setPicked] = useState<{ street: string; zip: string } | null>(null);
  if (picked) return <BlockJoinStep {...picked} onGo={onGo} />;
  return <BlockAddress onPicked={setPicked} />;
}

function BlockAddress({ onPicked }: { onPicked: (p: { street: string; zip: string }) => void }) {
  const [value, setValue] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const go = (s: string, z: string) => {
    if (!isSanJoseZip(z)) return setNudge("Add a San José ZIP, like 5343 Lenora Ave, 95124, or just 95124.");
    try {
      localStorage.setItem(SAVED, JSON.stringify({ street: s, zip: z }));
    } catch {
      /* private window */
    }
    onPicked({ street: s, zip: z });
  };
  const suggest = useStreetSuggest(
    value,
    (a) => {
      setValue(a.zip ? `${a.street}, ${a.zip}` : a.street);
      if (a.zip) go(a.street, a.zip);
      else input.current?.focus();
    },
    "block",
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = value.trim();
    if (/^\d{5}$/.test(v)) return go("", v);
    const { street, zip } = splitAddress(v);
    go(street, zip);
  };
  return (
    <div className="hl">
      <header className="mini-head">
        <div className="mini-in">
          <Wordmark />
          <p className="mini-tag">{BLOCK_NAME.toLowerCase()}</p>
        </div>
      </header>
      <main className="house-wrap">
        <div className="house-ask">
          <p className="eyebrow">{BLOCK_NAME} · San José</p>
          <h1>
            What's going on <em>around you?</em>
          </h1>
          <p className="hero-sub">That dumpster down the street, the scaffolding on the corner, the crew that starts at 7: the city's permits know. Free, every day.</p>
          <form className="lookup" noValidate onSubmit={submit}>
            <div className="sugg">
              <input
                ref={input}
                className={nudge ? "nudge w-full" : "w-full"}
                type="text"
                autoComplete="off"
                enterKeyHint="go"
                placeholder="5343 Lenora Ave, 95124"
                aria-label="Your address, or a ZIP"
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
              Show my block <span className="arr">→</span>
            </button>
          </form>
          {nudge && <p className="nudge-line">{nudge}</p>}
          <p className="blk-ask-note">Your address stays on this phone. We only use it to put your street first.</p>
        </div>
      </main>
    </div>
  );
}

/** After the address: "want this every morning?" One box, and a way past it. */
function BlockJoinStep({ street, zip, onGo }: { street: string; zip: string; onGo: (street: string, zip: string) => void }) {
  const where = street.replace(/^\d+[A-Za-z]?\s+/, "") || zip;
  const [done, setDone] = useState(false);
  useEffect(() => {
    track("block_join_shown", { zip, has_street: !!street });
  }, [zip, street]);
  return (
    <div className="hl">
      <header className="mini-head">
        <div className="mini-in">
          <Wordmark />
          <p className="mini-tag">{BLOCK_NAME.toLowerCase()}</p>
        </div>
      </header>
      <main className="house-wrap">
        <div className="house-ask blk-join-step">
          <p className="eyebrow">
            {BLOCK_NAME} · {zip}
          </p>
          <h1>
            Want the news around {where} <em>every morning?</em>
          </h1>
          <p className="hero-sub">What's proposed nearby, the big jobs, and anything new on your street. One short email, only when something's new. Free, and one tap to stop.</p>
          <JoinForm zip={zip} street={street} source="ask" onDone={() => setDone(true)} />
          <button
            type="button"
            className={done ? "btn blk-join-next" : "blk-join-skip"}
            onClick={() => {
              if (!done) track("block_join_skipped", { zip });
              onGo(street, zip);
            }}
          >
            {done ? (
              <>
                Show me {where} <span className="arr">→</span>
              </>
            ) : (
              `Not now, just show me ${where}`
            )}
          </button>
          <p className="blk-ask-note">We keep only your street name and email, never your house number. We never share either.</p>
        </div>
      </main>
    </div>
  );
}

const NEWS_ICON: Record<NewsKind, LucideIcon> = {
  development: Building2,
  rezoning: Landmark,
  lots: Grid2x2,
  restaurant: UtensilsCrossed,
  big: Construction,
  trees: TreeDeciduous,
  sign: Signpost,
};

/** One piece of news: what, where, when. Every line is the city's record. */
function NewsCard({ n }: { n: NewsItem }) {
  const Icon = NEWS_ICON[n.kind];
  const when = n.date ? freshness(n.date).replace(/^issued /, n.kind === "trees" ? "latest permit " : "filed ") : null;
  return (
    <article className={`blk-news-card n-${n.kind}`}>
      <span className="blk-news-ico" aria-hidden>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="blk-news-t">{n.title}</p>
        <p className="blk-news-d">{n.detail}</p>
        <p className="blk-news-m">
          {n.kind === "big" && n.address ? `${n.address} · ` : ""}
          {when}
        </p>
      </div>
    </article>
  );
}

/** Not their street? One small box, right under the headline. */
function StreetSwitch({ zip, street, onGo }: { zip: string; street: string; onGo: (street: string, zip: string) => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [nudge, setNudge] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const go = (s: string, z: string) => {
    if (!isSanJoseZip(z)) return setNudge("Add a San José ZIP, like Lenora Ave, 95124, or just 95124.");
    try {
      localStorage.setItem(SAVED, JSON.stringify({ street: s, zip: z }));
    } catch {
      /* private window */
    }
    setOpen(false);
    setValue("");
    onGo(s, z);
  };
  const suggest = useStreetSuggest(
    value,
    (a) => {
      setValue(a.zip ? `${a.street}, ${a.zip}` : a.street);
      if (a.zip) go(a.street, a.zip);
      else input.current?.focus();
    },
    "block_switch",
  );
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);
  if (!open)
    return (
      <button type="button" className="blk-switch" onClick={() => setOpen(true)}>
        <MapPin className="h-4 w-4" aria-hidden /> {street ? "Not your street? Show mine" : "Put my street first"}
      </button>
    );
  return (
    <form
      className="blk-switch-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const v = value.trim();
        if (/^\d{5}$/.test(v)) return go("", v);
        const { street: s, zip: z } = splitAddress(v);
        // A street with no ZIP: keep this ZIP.
        go(s || v, z || zip);
      }}
    >
      <div className="sugg">
        <input
          ref={input}
          type="text"
          enterKeyHint="go"
          autoComplete="off"
          placeholder={`Your street, ${zip}`}
          aria-label="Your street, or a ZIP"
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
        Show <span className="arr">→</span>
      </button>
      {nudge && <p className="nudge-line">{nudge}</p>}
    </form>
  );
}

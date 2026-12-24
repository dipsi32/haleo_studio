/**
 * /gift/:token: what the client opens. Who it's from, their note, then the start of
 * the home's story, read live from the city's record, and one button: claim it.
 * Claiming saves the home to their account (claim_gift) and opens the full history.
 * Logic: lib/realtorGifts.ts. Docs: docs/realtor-gifts.md.
 */
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Gift as GiftIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import HomeStory from "@/components/house/HomeStory";
import { track } from "@/lib/analytics";
import { houseAddress } from "@/lib/houseLookup";
import { houseReport } from "@/lib/houseReport";
import { useHomeData } from "@/lib/useHomeData";
import { homeHistoryUrl } from "@/lib/myHomes";
import { claimGift, firstName, giftError, giftPreview, type GiftPreview } from "@/lib/realtorGifts";
import "@/components/home/landing.css";
import "@/components/house/triage.css";
import "@/components/realtor/realtor.css";

export default function GiftHome() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const member = !!user && !user.is_anonymous;
  const uid = user?.id ?? null;
  const [g, setG] = useState<GiftPreview | null | undefined>(undefined);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) return;
    let alive = true;
    giftPreview(token)
      .then((p) => {
        if (!alive) return;
        setG(p);
        if (p && !p.from_you) track("gift_opened", { zip: p.zip, signed_in: member });
      })
      .catch(() => alive && setG(null));
    return () => {
      alive = false;
    };
  }, [token, loading, uid, member]);

  const address = useMemo(() => (g ? houseAddress(g.street, g.zip) : undefined), [g]);
  const data = useHomeData(address);
  const r = useMemo(
    () => (g && address ? houseReport({ street: g.street, zip: g.zip, signal: data.signal, parcel: data.parcel, inspections: data.inspections, reader: "owner" }) : null),
    [g, address, data.signal, data.parcel, data.inspections],
  );
  const ready = !!address && (data.settled || !!(data.parcel && data.cityDone));

  const claim = async () => {
    setBusy(true);
    setErr(null);
    try {
      const home = await claimGift(token);
      track("gift_claimed", { zip: home.zip });
      navigate(homeHistoryUrl(home));
    } catch (e) {
      setErr(giftError(e));
      setBusy(false);
    }
  };

  if (g === undefined) return <Shell><div className="rt-wait" aria-busy /></Shell>;
  if (g === null)
    return (
      <Shell>
        <div className="rt-card">
          <h1 className="rt-h">We couldn't find this gift.</h1>
          <p className="rt-sub">Check the link, or ask whoever sent it to send it again.</p>
        </div>
      </Shell>
    );

  const from = [g.realtor_name, g.brokerage].filter(Boolean).join(", ");
  const takenByOther = g.claimed && !g.claimed_by_you;

  return (
    <Shell>
      {g.from_you && <p className="rt-preview">This is what {g.client_name} sees. Only you see this line.</p>}
      <div className="gf-card">
        <div className="rt-bow" aria-hidden>
          <GiftIcon className="h-6 w-6" />
        </div>
        <p className="eyebrow">A gift from {from}</p>
        <h1 className="gf-h">
          {g.client_name}, here's the story of <em>{g.street}.</em>
        </h1>
        {g.note && (
          <blockquote className="gf-note">
            <p>{g.note}</p>
            <cite>{firstName(g.realtor_name)}</cite>
          </blockquote>
        )}
        <p className="gf-what">
          Every permit the City of San José has on your home, in plain words: what was done, when, and what got signed off. Yours to keep, in your Haleo account.
        </p>
      </div>

      <div className="gf-act">
        {takenByOther ? (
          <p className="rt-err">This gift was already claimed by someone else. Ask {firstName(g.realtor_name)} to send you your own.</p>
        ) : g.claimed_by_you ? (
          <Link className="btn" to={homeHistoryUrl(g)}>
            Open your home's history <span className="arr">→</span>
          </Link>
        ) : member ? (
          <button type="button" className="btn" disabled={busy || g.from_you} onClick={claim}>
            {busy ? "Opening it…" : "Claim your home's history"} <span className="arr">→</span>
          </button>
        ) : (
          <Link className="btn" to={`/login?next=${encodeURIComponent(`/gift/${token}`)}`} onClick={() => track("gift_opened", { zip: g.zip, step: "sign_in_clicked" })}>
            Claim it <span className="arr">→</span>
          </Link>
        )}
        {!member && !takenByOther && <p className="gf-fine">Sign in, and it's saved to your account for good. No card needed.</p>}
        {err && <p className="rt-err">{err}</p>}
      </div>
      {ready && r && r.rows.length > 0 && (
        <div className="gf-story">
          <p className="gf-peek">A first look, from the city's file</p>
          <HomeStory street={g.street} rows={r.rows} facts={data.city?.property?.facts} ground={r.ground} signal={data.signal} />
        </div>
      )}

      <p className="gf-src">
        Haleo reads the City of San José's public permit records. Haleo doesn't vet, endorse or rate anyone.
      </p>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="hl">
      <header className="mini-head">
        <div className="mini-in">
          <Link className="wordmark" to="/">
            haleo<span>.</span>
          </Link>
          <p className="mini-tag">a gift for you</p>
        </div>
      </header>
      <main className="rt">{children}</main>
    </div>
  );
}

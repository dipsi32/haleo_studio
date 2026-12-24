/**
 * /realtor: realtors give clients their home's history. Three screens, one at a time:
 * the pitch (signed out), their name (first visit), then the desk: gift a home,
 * share it, see who opened it. Three free credits; Realtor Pro makes them unlimited.
 * Logic: lib/realtorGifts.ts. Docs: docs/realtor-gifts.md.
 */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Copy, Gift as GiftIcon, Mail, MessageSquareText, Printer } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { useStreetSuggest } from "@/hooks/useStreetSuggest";
import ThumbsFeedback from "@/components/feedback/ThumbsFeedback";
import { track } from "@/lib/analytics";
import { REALTOR_PRICE, startCheckout } from "@/lib/billing";
import { isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { splitAddress } from "@/lib/landingCopy";
import { homeHistoryUrl } from "@/lib/myHomes";
import {
  FREE_CREDITS,
  giftError,
  giftHome,
  giftMessage,
  giftPath,
  giftStatus,
  mailtoHref,
  myGifts,
  myRealtorProfile,
  openHomeWithCredit,
  saveRealtorProfile,
  smsHref,
  type Gift,
  type RealtorProfile,
} from "@/lib/realtorGifts";
import "@/components/home/landing.css";
import "@/components/realtor/realtor.css";

export default function Realtor() {
  const { user, loading } = useAuth();
  const member = !!user && !user.is_anonymous;
  const [profile, setProfile] = useState<RealtorProfile | null | undefined>(undefined);
  const [plan, setPlan] = useState(false);
  const uid = user?.id ?? null;

  useEffect(() => {
    if (!member) return;
    let alive = true;
    myRealtorProfile().then((p) => alive && setProfile(p));
    supabase.rpc("has_realtor_plan").then(({ data }) => alive && setPlan(!!data));
    return () => {
      alive = false;
    };
  }, [member, uid]);

  return (
    <div className="hl">
      <header className="mini-head">
        <div className="mini-in">
          <Link className="wordmark" to="/">
            haleo<span>.</span>
          </Link>
          <p className="mini-tag">for realtors</p>
        </div>
      </header>
      <main className="rt">
        {loading || (member && profile === undefined) ? (
          <div className="rt-wait" aria-busy />
        ) : !member ? (
          <Pitch />
        ) : !profile ? (
          <Onboard onSaved={setProfile} />
        ) : (
          <Desk profile={profile} plan={plan} onProfile={setProfile} />
        )}
      </main>
    </div>
  );
}

function Pitch() {
  return (
    <section className="rt-pitch">
      <p className="eyebrow">For realtors · San José</p>
      <h1>
        Give every client <em>their home's whole story.</em>
      </h1>
      <p className="hero-sub">
        Every permit the city has on the house, in plain words: what was done, when, and what got signed off. Saved to their Haleo account for good, with your name on it.
      </p>
      <Link className="btn" to="/login?next=/realtor" onClick={() => track("realtor_profile_saved", { step: "pitch_clicked" })}>
        Your first {FREE_CREDITS} are on us <span className="arr">→</span>
      </Link>
      <ol className="rt-how">
        <li>
          <b>Type the address and your client's name.</b> Add a note if you like.
        </li>
        <li>
          <b>Text or email them the link.</b> It opens with your name and your note.
        </li>
        <li>
          <b>They sign in, and it's theirs.</b> You'll see when they've opened it.
        </li>
      </ol>
      <p className="rt-fine">
        A closing gift that's actually useful the day something breaks. Want to see one first?{" "}
        <Link to="/house/history/sample">Here's a sample home history.</Link>
      </p>
    </section>
  );
}

function Onboard({ onSaved }: { onSaved: (p: RealtorProfile) => void }) {
  const [f, setF] = useState({ name: "", brokerage: "", phone: "", dre: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr("Add your name, so your gifts can say who they're from.");
    setBusy(true);
    try {
      const p = await saveRealtorProfile(f);
      track("realtor_profile_saved", { step: "onboarded", has_brokerage: !!f.brokerage.trim() });
      onSaved(p);
    } catch (e2) {
      setErr(giftError(e2));
    } finally {
      setBusy(false);
    }
  };
  const field = (k: keyof typeof f, label: string, opt: boolean, extra?: { placeholder?: string; hint?: string; type?: string; autoComplete?: string }) => (
    <label className="rt-field">
      <span>
        {label}
        {opt && <i> · optional</i>}
      </span>
      <input
        type={extra?.type ?? "text"}
        value={f[k]}
        placeholder={extra?.placeholder}
        autoComplete={extra?.autoComplete}
        onChange={(e) => {
          setF({ ...f, [k]: e.target.value });
          setErr(null);
        }}
      />
      {extra?.hint && <small>{extra.hint}</small>}
    </label>
  );
  return (
    <form className="rt-card rt-onboard" onSubmit={submit} noValidate>
      <p className="eyebrow">Welcome</p>
      <h1 className="rt-h">How should your gifts be signed?</h1>
      <p className="rt-sub">Your clients see this on the gift. You have {FREE_CREDITS} free gifts to start.</p>
      {field("name", "Your name", false, { placeholder: "Pat Rivera", autoComplete: "name" })}
      {field("brokerage", "Brokerage", true, { placeholder: "Compass", autoComplete: "organization" })}
      {field("phone", "Phone", true, { type: "tel", autoComplete: "tel", hint: "So clients can reach you from the gift." })}
      {field("dre", "DRE license number", true, { hint: "For our records. We don't check it, and we don't show it." })}
      {err && <p className="rt-err">{err}</p>}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Start gifting"} <span className="arr">→</span>
      </button>
    </form>
  );
}

function Desk({ profile, plan, onProfile }: { profile: RealtorProfile; plan: boolean; onProfile: (p: RealtorProfile) => void }) {
  const navigate = useNavigate();
  const [gifts, setGifts] = useState<Gift[] | null>(null);
  const [sent, setSent] = useState<{ token: string; client: string; email: string; street: string; zip: string } | null>(null);
  const load = () => myGifts().then(setGifts);
  useEffect(() => {
    load();
  }, []);
  const refreshCredits = async () => {
    const p = await myRealtorProfile();
    if (p) onProfile(p);
  };
  const left = plan ? Infinity : profile.credits_left;

  return (
    <>
      <p className="eyebrow">Your gifts</p>
      <h1 className="rt-h">Hi {profile.name.split(/\s+/)[0]}. Who's closing?</h1>
      <p className="rt-credits">
        <GiftIcon className="h-4 w-4" aria-hidden />
        {plan ? "Realtor Pro: unlimited gifts" : left === 1 ? "1 free gift left" : `${left} free gifts left`}
      </p>

      {sent ? (
        <Sent sent={sent} realtor={profile.name} onAnother={() => setSent(null)} />
      ) : left > 0 ? (
        <GiftForm
          onGifted={async (g) => {
            setSent(g);
            await Promise.all([load(), refreshCredits()]);
          }}
          onOpenSelf={async (street, zip) => {
            await openHomeWithCredit(street, zip);
            track("realtor_credit_used", { zip });
            await refreshCredits();
            navigate(homeHistoryUrl({ street, zip }));
          }}
        />
      ) : (
        <div className="rt-card rt-out">
          <h2>You've given all {FREE_CREDITS} free gifts.</h2>
          <p>
            Realtor Pro makes them unlimited, and opens every San José home's history for you too. {REALTOR_PRICE}, cancel anytime.
          </p>
          <button
            type="button"
            className="btn"
            onClick={async () => {
              const r = await startCheckout({ kind: "realtor", returnPath: "/realtor" });
              if ("granted" in r) window.location.reload();
            }}
          >
            Go unlimited <span className="arr">→</span>
          </button>
        </div>
      )}

      {gifts && gifts.length > 0 && (
        <section className="rt-list">
          <h2>Sent</h2>
          <ul>
            {gifts.map((g) => {
              const s = giftStatus(g);
              return (
                <li key={g.token}>
                  <div>
                    <b>{g.client_name}</b>
                    <span>{g.street}</span>
                  </div>
                  <span className={`rt-pill ${s.tone}`}>
                    {s.tone === "done" && <Check className="h-3.5 w-3.5" aria-hidden />} {s.label}
                  </span>
                  <Link className="rt-mini" to={giftPath(g.token)}>
                    See it
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

function GiftForm({
  onGifted,
  onOpenSelf,
}: {
  onGifted: (g: { token: string; client: string; email: string; street: string; zip: string }) => Promise<void>;
  onOpenSelf: (street: string, zip: string) => Promise<void>;
}) {
  const [addr, setAddr] = useState("");
  const [client, setClient] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState<"gift" | "self" | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const suggest = useStreetSuggest(
    addr,
    (a) => {
      setAddr(a.zip ? `${a.street}, ${a.zip}` : a.street);
      if (!a.zip) input.current?.focus();
    },
    "realtor_gift",
  );
  const address = () => {
    const { street, zip } = splitAddress(addr);
    if (!looksLikeStreet(street) || !isSanJoseZip(zip)) {
      setErr("Add the full San José address with ZIP, like 5343 Lenora Ave, 95124.");
      return null;
    }
    return { street, zip };
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const a = address();
    if (!a) return;
    if (!client.trim()) return setErr("Add your client's name, so the gift can say who it's for.");
    setBusy("gift");
    try {
      const token = await giftHome({ ...a, client, email, note });
      track("realtor_gift_sent", { zip: a.zip, has_email: !!email.trim(), has_note: !!note.trim() });
      await onGifted({ token, client, email, ...a });
    } catch (e2) {
      setErr(giftError(e2));
    } finally {
      setBusy(null);
    }
  };
  const self = async () => {
    const a = address();
    if (!a) return;
    setBusy("self");
    try {
      await onOpenSelf(a.street, a.zip);
    } catch (e2) {
      setErr(giftError(e2));
      setBusy(null);
    }
  };
  return (
    <form className="rt-card" onSubmit={submit} noValidate>
      <label className="rt-field">
        <span>The home</span>
        <div className="sugg">
          <input
            ref={input}
            type="text"
            autoComplete="off"
            placeholder="5343 Lenora Ave, 95124"
            value={addr}
            {...suggest.inputProps}
            onChange={(e) => {
              setAddr(e.target.value);
              setErr(null);
            }}
          />
          {suggest.list}
        </div>
      </label>
      <label className="rt-field">
        <span>Your client's name</span>
        <input type="text" value={client} placeholder="Sam Lee" onChange={(e) => (setClient(e.target.value), setErr(null))} />
      </label>
      <label className="rt-field">
        <span>
          Their email<i> · optional</i>
        </span>
        <input type="email" value={email} placeholder="sam@example.com" onChange={(e) => setEmail(e.target.value)} />
        <small>Only to fill in the email for you. Haleo doesn't email them.</small>
      </label>
      <label className="rt-field">
        <span>
          A note from you<i> · optional</i>
        </span>
        <textarea rows={3} maxLength={600} value={note} placeholder="Congrats on the new place! Here's everything the city has on it." onChange={(e) => setNote(e.target.value)} />
      </label>
      {err && <p className="rt-err">{err}</p>}
      <button className="btn" type="submit" disabled={!!busy}>
        {busy === "gift" ? "Wrapping it…" : "Gift this home"} <span className="arr">→</span>
      </button>
      <button type="button" className="rt-self" disabled={!!busy} onClick={self}>
        {busy === "self" ? "Opening…" : "Or open it for yourself (uses 1 gift)"}
      </button>
    </form>
  );
}

function Sent({ sent, realtor, onAnother }: { sent: { token: string; client: string; email: string; street: string; zip: string }; realtor: string; onAnother: () => void }) {
  const url = `${window.location.origin}${giftPath(sent.token)}`;
  const msg = giftMessage({ client: sent.client, realtor, street: sent.street, url });
  const [copied, setCopied] = useState(false);
  const shared = (how: string) => track("realtor_gift_shared", { how });
  const cert = `/house/certificate?${new URLSearchParams({ street: sent.street, zip: sent.zip })}`;
  return (
    <div className="rt-card rt-sent">
      <div className="rt-bow" aria-hidden>
        <GiftIcon className="h-6 w-6" />
      </div>
      <h2>Wrapped. Now send it to {sent.client.split(/\s+/)[0]}.</h2>
      <p className="rt-msg">{msg}</p>
      <div className="rt-share">
        <a className="btn" href={smsHref(msg)} onClick={() => shared("text")}>
          <MessageSquareText className="h-4 w-4" aria-hidden /> Text it
        </a>
        <a className="rt-ghost" href={mailtoHref(sent.email || null, sent.street, msg)} onClick={() => shared("email")}>
          <Mail className="h-4 w-4" aria-hidden /> Email it
        </a>
        <button
          type="button"
          className="rt-ghost"
          onClick={async () => {
            await navigator.clipboard.writeText(url).catch(() => undefined);
            setCopied(true);
            shared("copy");
          }}
        >
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
      <Link className="rt-cert" to={cert} onClick={() => shared("certificate")}>
        <Printer className="h-4 w-4" aria-hidden /> Handing over keys in person? Print the home's story as a keepsake for the closing card.
      </Link>
      <button type="button" className="rt-self" onClick={onAnother}>
        Gift another home
      </button>
      <ThumbsFeedback spot="realtor_sent" prompt="Was that easy?" />
    </div>
  );
}

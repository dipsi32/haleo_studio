// /permit-check: "Check on a permit you applied for" ($19, docs/permit-check.md).
// One box: the permit number. Free: where it stands in one line, and whose move
// it is. The $19 check: every step in plain words, the reviewer the city lists,
// what to do next, and a message already written. Read live from the city's
// portal by the permit-check function; the words come from _shared/permitCheck.ts.
// Buying needs a real account: a guest signs in and comes back with ?buy=1,
// which starts the checkout; Stripe returns with ?paid=1 and we wait for the
// payment to land.
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Copy, ExternalLink, Loader2, MessageSquareText } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { isMember } from "@/lib/authReturn";
import { PERMIT_PRICE, startCheckout } from "@/lib/billing";
import { track } from "@/lib/analytics";
import { houseUrl } from "@/lib/houseLookup";
import { PERMIT_CHECK } from "@/lib/permitCheckCopy";
import type { CheckWho, PermitCheck as Full, Preview } from "../../supabase/functions/_shared/permitCheck";
import { day } from "../../supabase/functions/_shared/permitWatch";

type Result = {
  ok: boolean;
  error?: string;
  permit?: string;
  folderRsn?: string;
  street?: string;
  zip?: string | null;
  what?: string | null;
  city?: string;
  preview?: Preview;
  paid?: boolean;
  check?: Full;
};

const PERMIT = /^\d{4}-\d{3,7}-[A-Z]{2}$/;
const tidy = (v: string) => v.trim().toUpperCase().replace(/\s+/g, "");
const WHO: Record<CheckWho, { label: string; dot: string }> = {
  city: { label: "The city has it", dot: "bg-sage" },
  you: { label: "Your side's move", dot: "bg-accent" },
  nobody: { label: "Nothing to chase", dot: "bg-muted-foreground" },
};
const STATE_TONE: Record<string, string> = {
  done: "text-sage",
  changes: "text-[#b4532a]",
  received: "text-foreground",
  open: "text-foreground",
  not_started: "text-muted-foreground",
};

export default function PermitCheck() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const member = isMember(user);
  const q = tidy(params.get("permit") ?? "");
  const [typed, setTyped] = useState(q);
  const [nudge, setNudge] = useState<string | null>(null);
  const [r, setR] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const justPaid = params.get("paid") === "1";

  useEffect(() => {
    track("permit_check_opened", { with_permit: !!q });
  }, [q]);

  const look = useCallback(async (permit: string) => {
    const { data, error: e } = await supabase.functions.invoke("permit-check", { body: { permit } });
    return (e ? { ok: false, error: "unavailable" } : data) as Result;
  }, []);

  // Look the permit up; after paying, wait for Stripe's webhook to land (a few seconds).
  useEffect(() => {
    if (!PERMIT.test(q)) return setR(null);
    let live = true;
    setR(null);
    (async () => {
      let res = await look(q);
      for (let i = 0; live && justPaid && res.ok && !res.paid && i < 8; i++) {
        await new Promise((ok) => setTimeout(ok, 2500));
        res = await look(q);
      }
      if (!live) return;
      setR(res);
      if (res.ok && res.preview) track("permit_check_looked", { stage: res.preview.stage, who: res.preview.who, paid: !!res.paid });
      if (res.paid) track("permit_check_read", { stage: res.preview?.stage, just_paid: justPaid });
    })();
    return () => {
      live = false;
    };
    // member: a sign-in changes what we're allowed to show.
  }, [q, justPaid, look, member]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = tidy(typed);
    if (!PERMIT.test(p)) return setNudge(PERMIT_CHECK.nudge);
    setNudge(null);
    setParams({ permit: p });
  };

  const here = `/permit-check?permit=${encodeURIComponent(q)}`;
  const buy = useCallback(async () => {
    if (!r?.permit) return;
    track("permit_check_buy", { member, stage: r.preview?.stage });
    if (!member) return navigate(`/login?next=${encodeURIComponent(`${here}&buy=1`)}`);
    setBusy(true);
    setError(null);
    const res = await startCheckout({ kind: "permit", permit: r.permit, folderRsn: r.folderRsn, returnPath: here });
    if ("granted" in res) window.location.assign(`${here}&paid=1`);
    else if ("error" in res) {
      setError(res.error);
      setBusy(false);
    }
  }, [r, member, navigate, here]);

  // Back from signing in: straight on to the payment.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !member || params.get("buy") !== "1" || !r?.ok || r.paid) return;
    resumed.current = true;
    const next = new URLSearchParams(params);
    next.delete("buy");
    setParams(next, { replace: true });
    buy();
  }, [member, params, r, buy, setParams]);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      track("permit_check_copied", { stage: r?.preview?.stage });
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* the text stays on screen to copy by hand */
    }
  };

  const p = r?.preview;
  const c = r?.check;
  const where = [r?.what, r?.street].filter(Boolean).join(" · ");

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader floating={false} />
      <main className="mx-auto max-w-xl px-5 pb-24 pt-8 sm:pt-14">
        {!q || !PERMIT.test(q) ? (
          <>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#b4532a]">{PERMIT_CHECK.eyebrow}</p>
            <h1 className="mt-3 text-balance font-display text-[38px] font-medium leading-[1.04] tracking-[-0.025em] sm:text-[48px]">
              {PERMIT_CHECK.title} <span className="block text-muted-foreground">{PERMIT_CHECK.turn}</span>
            </h1>
            <p className="mt-5 text-[17px] leading-[1.45]">{PERMIT_CHECK.lead}</p>
            <form onSubmit={submit} className="mt-8 flex flex-col gap-2 rounded-[28px] border border-border bg-card p-2 shadow-lift sm:flex-row sm:rounded-full">
              <label className="sr-only" htmlFor="check-permit">
                {PERMIT_CHECK.field}
              </label>
              <input
                id="check-permit"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={PERMIT_CHECK.placeholder}
                autoCapitalize="characters"
                className="min-h-[52px] min-w-0 flex-1 rounded-full bg-transparent px-4 text-[16px] outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-accent/40"
              />
              <button type="submit" className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90">
                {PERMIT_CHECK.button} <ArrowRight className="h-4 w-4" />
              </button>
            </form>
            {nudge && <p className="mt-3 px-2 text-[14px] text-[#b4532a]">{nudge}</p>}
            <p className="mt-3 px-2 text-[14px] text-muted-foreground">{PERMIT_CHECK.where}</p>
            <p className="mt-10 text-[15px] text-muted-foreground">
              {PERMIT_CHECK.noNumber}{" "}
              <Link to="/watch" className="font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground">
                {PERMIT_CHECK.byAddress}
              </Link>
            </p>
          </>
        ) : !r ? (
          <p className="flex items-center gap-2 pt-6 text-[16px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {justPaid ? PERMIT_CHECK.confirming : PERMIT_CHECK.reading}
          </p>
        ) : !r.ok || !p ? (
          <>
            <h1 className="font-display text-[32px] font-medium leading-tight">{r.error === "not_found" ? PERMIT_CHECK.notFound : PERMIT_CHECK.down}</h1>
            <p className="mt-3 text-[16px] leading-[1.5] text-muted-foreground">{r.error === "not_found" ? PERMIT_CHECK.notFoundSub : PERMIT_CHECK.downSub}</p>
            <button type="button" onClick={() => setParams({})} className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border px-5 text-[15px] font-semibold hover:border-foreground">
              {PERMIT_CHECK.again}
            </button>
          </>
        ) : (
          <>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Permit {r.permit}</p>
            {where && <p className="mt-1 text-[15px] text-muted-foreground">{where}</p>}
            <h1 className="mt-4 text-balance font-display text-[34px] font-medium leading-[1.06] tracking-[-0.02em] sm:text-[42px]">{p.headline}</h1>
            <p className="mt-3 text-[17px] leading-[1.5]">{p.sub}</p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-[14px] font-semibold">
              <span className={`h-2.5 w-2.5 rounded-full ${WHO[p.who].dot}`} aria-hidden /> {WHO[p.who].label}
            </p>
            <p className="mt-3 text-[13px] text-muted-foreground">{PERMIT_CHECK.source}</p>

            {c ? (
              <FullRead c={c} r={r} copied={copied} onCopy={copy} />
            ) : (
              <section aria-labelledby="buy" className="mt-10 rounded-[28px] border border-border bg-card p-6 shadow-soft sm:p-8">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 id="buy" className="font-display text-[26px] font-medium leading-tight">
                    {PERMIT_CHECK.offer.title}
                  </h2>
                  <span className="shrink-0 rounded-full bg-accent/20 px-3.5 py-1.5 text-[15px] font-semibold text-[#8a4a10]">{PERMIT_PRICE}</span>
                </div>
                <ul className="mt-5 space-y-3">
                  {PERMIT_CHECK.offer.items.map((it) => (
                    <li key={it} className="flex gap-3 text-[16px] leading-[1.45]">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-sage" aria-hidden /> {it}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={buy}
                  disabled={busy || justPaid}
                  className="mt-7 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-foreground px-6 text-[16px] font-semibold text-background transition-smooth hover:bg-foreground/90 disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {PERMIT_CHECK.offer.button(PERMIT_PRICE)}
                </button>
                {justPaid && <p className="mt-3 text-[14px] text-muted-foreground">{PERMIT_CHECK.slow}</p>}
                {error && <p className="mt-3 text-[14px] text-[#b4532a]">{error}</p>}
                <p className="mt-4 text-[14px] leading-snug text-muted-foreground">
                  {PERMIT_CHECK.offer.free}{" "}
                  <Link to={r.street && r.zip ? `/watch?${new URLSearchParams({ street: r.street, zip: r.zip })}` : "/watch"} className="font-semibold text-foreground underline decoration-border underline-offset-4">
                    {PERMIT_CHECK.offer.alerts}
                  </Link>
                </p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/** The $19 read: what to do next, the message, then every step. */
function FullRead({ c, r, copied, onCopy }: { c: Full; r: Result; copied: boolean; onCopy: (t: string) => void }) {
  return (
    <>
      <section aria-labelledby="next" className="mt-10">
        <h2 id="next" className="font-display text-[26px] font-medium">
          {PERMIT_CHECK.read.next}
        </h2>
        <ol className="mt-4 space-y-3">
          {c.next.map((n, i) => (
            <li key={n} className="flex gap-3 text-[16px] leading-[1.5]">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-foreground text-[13px] font-semibold text-background">{i + 1}</span>
              <span className="pt-0.5">{n}</span>
            </li>
          ))}
        </ol>
      </section>

      {c.message && (
        <section aria-labelledby="msg" className="mt-8 rounded-[24px] border border-border bg-card p-5 shadow-soft sm:p-6">
          <p id="msg" className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <MessageSquareText className="h-4 w-4" aria-hidden /> {PERMIT_CHECK.read.message(c.message.to)}
          </p>
          <p className="mt-3 text-[16px] leading-[1.55]">{c.message.text}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => onCopy(c.message!.text)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-foreground px-4 text-[15px] font-semibold text-background">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? PERMIT_CHECK.read.copied : PERMIT_CHECK.read.copy}
            </button>
            <a href={`sms:?&body=${encodeURIComponent(c.message.text)}`} className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border px-4 text-[15px] font-semibold sm:hidden">
              {PERMIT_CHECK.read.text}
            </a>
          </div>
        </section>
      )}

      <section aria-labelledby="steps" className="mt-10">
        <h2 id="steps" className="font-display text-[26px] font-medium">
          {PERMIT_CHECK.read.steps}
        </h2>
        <ul className="mt-3 divide-y divide-border border-y border-border">
          {c.steps.map((s, i) => (
            <li key={`${s.name}-${i}`} className="flex items-start justify-between gap-4 py-3.5">
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold leading-snug">{s.name}</span>
                {(s.who || s.days !== null) && (
                  <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">
                    {[s.days !== null ? `Open ${s.days === 1 ? "1 day" : `${s.days} days`}` : null, s.who ? `${s.who}${s.whoEmail ? `, ${s.whoEmail}` : ""}` : null].filter(Boolean).join(" · ")}
                  </span>
                )}
              </span>
              <span className={`shrink-0 text-right text-[14px] font-semibold ${STATE_TONE[s.state]}`}>
                {s.label}
                {s.state === "done" && s.date && <span className="block text-[13px] font-normal text-muted-foreground">{day(s.date, new Date())}</span>}
              </span>
            </li>
          ))}
        </ul>
        {!c.steps.length && <p className="mt-3 text-[15px] text-muted-foreground">{PERMIT_CHECK.read.noSteps}</p>}
      </section>

      <div className="mt-8 flex flex-col gap-3">
        {r.city && (
          <a href={r.city} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-[15px] font-semibold underline decoration-border underline-offset-4 hover:decoration-foreground">
            {PERMIT_CHECK.read.city} <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
        )}
        {r.street && r.zip && c.stage !== "finaled" && c.stage !== "cancelled" && (
          <Link to={`/watch?${new URLSearchParams({ street: r.street, zip: r.zip })}`} className="inline-flex items-center gap-2 text-[15px] font-semibold underline decoration-border underline-offset-4 hover:decoration-foreground">
            {PERMIT_CHECK.read.watch} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
        {r.street && r.zip && (
          <Link to={houseUrl(r.street, r.zip)} className="inline-flex items-center gap-2 text-[15px] font-semibold underline decoration-border underline-offset-4 hover:decoration-foreground">
            {PERMIT_CHECK.read.house} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
      </div>
    </>
  );
}

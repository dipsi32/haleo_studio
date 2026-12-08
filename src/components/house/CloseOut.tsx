// "Here's who closes it": shown on /house only when a permit never got its
// final inspection. What it means for this reader, a message already written
// (to the contractor who pulled it, or for a buyer, to the seller), and a way
// to find someone who does that kind of work nearby. Logic in src/lib/closeOut.ts.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ClipboardCopy, MessageCircle } from "lucide-react";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { closeOut } from "@/lib/closeOut";
import { smsLink, type Reader } from "@/lib/houseReport";
import type { RecordRow } from "@/lib/homeRecord";
import type { HouseAs } from "@/lib/homeIntent";
import { SourceBadge } from "@/components/quote/QuoteBits";

type Props = {
  rows: RecordRow[];
  reader: Reader;
  as?: HouseAs | null;
  street: string;
  zip: string;
  /** Inside the summary's step, which already names the permit: just what it means and what to do. */
  bare?: boolean;
};

const onPhone = () => typeof navigator !== "undefined" && /iPhone|iPad|Android/i.test(navigator.userAgent);

export default function CloseOut({ rows, reader, as, street, zip, bare = false }: Props) {
  const c = useMemo(() => closeOut({ rows, reader, as, street, zip }), [rows, reader, as, street, zip]);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (c) track("house_closeout_shown", { reader, count: c.count, kind: c.kind, known: c.known });
  }, [c, reader]);
  if (!c) return null;

  const phone = onPhone();
  const askLeads = c.lead === "ask";
  const button = "inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-semibold transition-smooth";
  const findLink = (
    <Link
      to={c.find.href}
      onClick={() => track("house_closeout_find", { reader, kind: c.kind, known: c.known })}
      className={askLeads ? "hit inline-flex items-center gap-1.5 text-[14px] font-semibold underline-offset-4 hover:underline" : `${button} bg-foreground text-background hover:bg-foreground/90`}
    >
      {c.find.label} <ArrowRight className="h-4 w-4" />
    </Link>
  );

  return (
    <section aria-label="Close out the unfinished permit" className={bare ? "" : "rounded-2xl border border-border bg-card p-5 md:p-6"}>
      {!bare && (
        <>
          <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {c.count === 1 ? "One thing to close out" : `${c.count} things to close out`}
          </p>
          <h2 className="mt-1.5 text-[22px] font-semibold leading-[1.2] tracking-[-0.015em]">
            {c.headline[0]} <span className="text-muted-foreground">{c.headline[1]}</span>
          </h2>
        </>
      )}
      <p className={`${bare ? "" : "mt-2 "}text-[15px] leading-[1.45]`}>
        {c.meaning} <SourceBadge source="ours" className="ml-0.5" />
      </p>

      {!askLeads && <div className="mt-4">{findLink}</div>}

      {c.ask && !askLeads && (
        <button
          type="button"
          onClick={() => {
            if (!copyText(c.ask!.text)) return;
            track("house_closeout_ask", { to: c.ask!.to, via: "copy", reader, lead: "find" });
            setCopied(true);
            setTimeout(() => setCopied(false), 2200);
          }}
          className="hit mt-3 block w-full text-center text-[14px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          {copied ? "Copied. Paste it in a text or email" : `Or copy a text to ${c.ask.label.replace(/^Text /, "")}, who did the work`}
        </button>
      )}

      {c.ask && askLeads && (
        <div className="mt-4">
          <p className="text-[12px] font-semibold text-muted-foreground">{c.ask.to === "seller" ? "A note for the seller, ready to send" : "A text, ready to send"}</p>
          <p className="mt-1 rounded-xl bg-secondary px-3.5 py-3 text-[14px] leading-[1.4] text-foreground/85">{c.ask.text}</p>
          <div className="mt-3">
            {phone && c.ask.to === "contractor" ? (
              <a href={smsLink(c.ask.text)} onClick={() => track("house_closeout_ask", { to: c.ask!.to, via: "sms", reader })} className={`${button} bg-foreground text-background hover:bg-foreground/90`}>
                <MessageCircle className="h-4 w-4" /> {c.ask.label}
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!copyText(c.ask!.text)) return;
                  track("house_closeout_ask", { to: c.ask!.to, via: "copy", reader });
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2200);
                }}
                className={`${button} bg-foreground text-background hover:bg-foreground/90`}
              >
                {copied ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />}
                {copied ? "Copied. Paste it in a text or email" : c.ask.to === "seller" ? c.ask.label : `Copy the text to ${c.ask.label.replace(/^Text /, "")}`}
              </button>
            )}
          </div>
        </div>
      )}

      {askLeads && <div className="mt-4 flex justify-center">{findLink}</div>}
      {c.more && <p className="mt-3 text-[14px] text-muted-foreground">{c.more}</p>}
    </section>
  );
}

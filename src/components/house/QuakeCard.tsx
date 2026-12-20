// "Is your house ready for a big quake?" Opens from its step in "In short" on /house.
// What the record says about a retrofit, the one thing only they can tell us (is there
// a crawl space), then what to do: Brace + Bolt's grant, the CEA's discount. Every
// program line says when we read it. Logic and words: src/lib/homeReady.ts.
import { useState } from "react";
import { ArrowUpRight, Check, Send } from "lucide-react";
import { track } from "@/lib/analytics";
import { CEA, CRAWL_ANSWER, EBB, type Crawl, type QuakeRead } from "@/lib/homeReady";
import { Badge, Facts, ReadAt } from "@/components/house/ReadyBits";

const OURS = { kind: "ours", label: "Our read" } as const;
const chip = "min-h-[44px] rounded-full border px-4 text-[14px] font-semibold transition-smooth";

export default function QuakeCard({ quake, onShare }: { quake: QuakeRead; onShare: () => Promise<boolean> }) {
  const [crawl, setCrawl] = useState<Crawl | null>(null);
  const [copied, setCopied] = useState(false);
  const answer = (c: Crawl) => {
    setCrawl(c);
    track("house_quake_answer", { crawl: c, status: quake.status });
  };
  const program = (which: string) => () => track("house_quake_program", { program: which, status: quake.status, zip_on_list: quake.ebbZip });

  const steps: { title: string; body: string; source: { name: string; href: string }; link?: { label: string; href: string } }[] = [];
  if (quake.status === "none" && crawl !== "no") {
    steps.push(
      quake.ebbZip
        ? {
            title: "Ask for a Brace + Bolt grant",
            body: `Your ZIP is on the program's list. It's up to ${EBB.grant} toward a standard retrofit, and up to ${EBB.extra} more if your household earns ${EBB.incomeCap} a year or less. Registration is closed right now, so sign up and they'll email you when it opens.`,
            source: { name: "Brace + Bolt", href: EBB.href },
            link: { label: "Get the opening email", href: EBB.signup },
          }
        : {
            title: "Get a retrofit priced",
            body: `Your ZIP isn't on Brace + Bolt's grant list this year. By the program's own numbers, a retrofit by a licensed contractor usually costs ${EBB.cost}.`,
            source: { name: "Brace + Bolt", href: EBB.href },
          },
    );
  }
  if (quake.status === "unfinished") {
    steps.push({
      title: "Book the final inspection",
      body: "Whoever pulled the permit can usually book it. Once it passes, the retrofit is on the city's record for good.",
      source: { name: "Brace + Bolt", href: EBB.href },
    });
  }
  steps.push(
    quake.status === "done"
      ? {
          title: "Ask your insurer for the retrofit discount",
          body: `If you carry a CEA earthquake policy, it lists up to ${CEA.upTo} off for retrofitted houses built before 1980. Your insurer will want a Dwelling Retrofit Verification form, filled out by an inspection professional.`,
          source: { name: "CEA", href: CEA.href },
        }
      : {
          title: crawl === "no" ? "Ask your insurer about earthquake cover" : "Tell your insurer once it's done",
          body:
            crawl === "no"
              ? "Your home policy doesn't cover earthquake damage. The insurance card below has the questions to ask."
              : `The California Earthquake Authority lists up to ${CEA.upTo} off its earthquake premium for retrofitted houses built before 1980.`,
          source: { name: "CEA", href: CEA.href },
        },
  );

  return (
    <section id="quake" aria-label="Earthquake readiness" className="space-y-4">
      <div>
        <p className="text-[15px] leading-[1.45] text-foreground/85">{quake.sub}</p>
      </div>

      <Facts facts={quake.facts} />

      {quake.status === "none" && (
        <div className="rounded-2xl bg-amber-50 p-4 dark:bg-amber-950/20">
          <p className="text-[15px] font-semibold leading-snug">Is there a crawl space under your floor?</p>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Is there a crawl space under your floor?">
            {(["yes", "no", "unsure"] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={crawl === c}
                onClick={() => answer(c)}
                className={`${chip} ${crawl === c ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:bg-secondary"}`}
              >
                {c === "yes" ? "Yes" : c === "no" ? "No, it's on a slab" : "Not sure"}
              </button>
            ))}
          </div>
          {crawl && (
            <p className="mt-3 text-[15px] leading-[1.45]">
              {CRAWL_ANSWER[crawl]} <Badge source={OURS} className="ml-0.5 align-middle" />
            </p>
          )}
        </div>
      )}

      <ol className="space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span aria-hidden className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-amber-400 text-[12px] font-bold">
              {i + 1}
            </span>
            <div className="min-w-0">
              <p className="text-[15px] font-semibold leading-snug">{s.title}</p>
              <p className="mt-1 text-[14px] leading-[1.45] text-muted-foreground">{s.body}</p>
              {s.link && (
                <a href={s.link.href} target="_blank" rel="noopener noreferrer" onClick={program("ebb_signup")} className="mt-2 inline-flex items-center gap-1 text-[14px] font-semibold underline decoration-border underline-offset-4 hover:decoration-foreground">
                  {s.link.label} <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <div>
                <ReadAt name={s.source.name} href={s.source.href} onOpen={program(s.source.name === "CEA" ? "cea" : "ebb")} />
              </div>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-col items-start gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[14px] text-muted-foreground">Know a neighbor in an older house?</p>
        <button
          type="button"
          onClick={async () => {
            if (!(await onShare())) return;
            setCopied(true);
            setTimeout(() => setCopied(false), 2200);
          }}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-foreground px-4 text-[14px] font-semibold transition-smooth hover:bg-foreground hover:text-background">
          {copied ? <Check className="h-4 w-4" /> : <Send className="h-4 w-4" />} {copied ? "Link copied" : "Send the quake check"}
        </button>
      </div>
    </section>
  );
}

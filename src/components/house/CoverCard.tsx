// "Am I covered?" Opens from its step in "In short" on /house. What a standard home
// policy leaves out (in the Department of Insurance's words), what this address is
// exposed to, and three questions for their insurer, written for them. We never read
// their policy here, so it says "Not checked", and we never quote a premium.
// Logic and words: src/lib/homeReady.ts.
import { useState } from "react";
import { Check, ClipboardCopy } from "lucide-react";
import { track } from "@/lib/analytics";
import { copyText } from "@/lib/copyText";
import { CDI, type CoverRead } from "@/lib/homeReady";
import { Facts, ReadAt } from "@/components/house/ReadyBits";

export default function CoverCard({ cover }: { cover: CoverRead }) {
  const [copied, setCopied] = useState(false);
  const text = cover.questions.map((q, i) => `${i + 1}. ${q}`).join("\n");
  return (
    <section id="cover" aria-label="What your insurance covers" className="space-y-4">
      <div>
        <p className="text-[15px] leading-[1.45] text-foreground/85">
          Home policies don't cover earthquake, flood or landslide damage. Fire after a quake is the exception.
        </p>
        <ReadAt name="CA Department of Insurance" href={CDI.href} />
      </div>

      <Facts facts={cover.facts} />

      <div className="rounded-2xl bg-secondary p-4">
        <p className="text-[15px] font-semibold">Three questions for your insurer</p>
        <ol className="mt-2 space-y-2 text-[14px] leading-[1.45]">
          {cover.questions.map((q, i) => (
            <li key={q} className="flex gap-2">
              <span className="font-semibold text-muted-foreground">{i + 1}.</span> <span>{q}</span>
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => {
            if (!copyText(text)) return;
            track("house_cover_copied", { questions: cover.questions.length });
            setCopied(true);
            setTimeout(() => setCopied(false), 2200);
          }}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90"
        >
          {copied ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />}
          {copied ? "Copied. Paste them in an email to your insurer" : "Copy the questions"}
        </button>
      </div>
    </section>
  );
}

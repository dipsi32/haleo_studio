// /find, step 4: "Add a few photos, get sharper quotes." Everything happens in
// place: the photos land, Haleo's read appears under them, its one-tap
// questions are answered right there, and "Anything you'd like fixed?" sits
// below. No scope, budget or timing: the slideout already asked.
import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Loader2, RotateCw, Sparkles, Video, X } from "lucide-react";
import QuickRead from "@/components/intake/QuickRead";
import Chips from "@/components/find/Chips";
import { filesToAssets, type MediaAsset } from "@/lib/intake";
import type { SpaceRead } from "@/lib/spaceFindings";
import type { SpaceAnalysisStatus } from "@/lib/spaceAnalysis";
import { track } from "@/lib/analytics";

type Props = {
  media: MediaAsset[];
  onAdd: (a: MediaAsset[]) => void;
  onRemove: (id: string) => void;
  /** The space read, as it comes in. */
  status: SpaceAnalysisStatus;
  read: SpaceRead | null;
  readNotes?: string[];
  readError: string | null;
  onRetry: () => void;
  answers: Record<string, string>;
  onAnswer: (id: string, answer: string) => void;
  /** "Anything you'd like fixed?" */
  fixOptions: string[];
  fixes: string[];
  onFix: (v: string) => void;
  note: string;
  onNote: (v: string) => void;
  /** "the kitchen" */
  space: string;
};

export default function SharperQuotes(p: Props) {
  const input = useRef<HTMLInputElement>(null);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files);
    const photos = list.filter((f) => !f.type.startsWith("video/"));
    const videos = list.filter((f) => f.type.startsWith("video/"));
    const assets = [...(photos.length ? await filesToAssets(photos, "photo") : []), ...(videos.length ? await filesToAssets(videos, "video") : [])];
    p.onAdd(assets);
    track("find_photos_added", { photos: photos.length, videos: videos.length });
  };
  const working = p.status === "uploading" || p.status === "analyzing";

  return (
    <div className="space-y-6">
      {/* The photos */}
      <div>
        <input ref={input} type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => add(e.target.files).then(() => (e.target.value = ""))} />
        {p.media.length === 0 ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="group flex w-full items-center gap-4 rounded-3xl border-2 border-dashed border-foreground/20 bg-card p-5 text-left transition-smooth hover:border-foreground/50 md:p-6"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent text-foreground">
              <Camera className="h-6 w-6" strokeWidth={1.9} />
            </span>
            <span className="min-w-0">
              <span className="block text-[17px] font-medium">Add photos of {p.space}</span>
              <span className="mt-0.5 block text-[14px] leading-snug text-muted-foreground">Two or three wide shots, plus anything that bugs you. A short video works too.</span>
            </span>
          </button>
        ) : (
          <div className="flex flex-wrap gap-2">
            {p.media.map((m) => (
              <div key={m.id} className="relative h-20 w-20 overflow-hidden rounded-2xl border border-border bg-secondary">
                {m.kind === "video" ? (
                  <span className="grid h-full w-full place-items-center bg-foreground/90 text-background">
                    <Video className="h-5 w-5" />
                  </span>
                ) : (
                  <img src={m.url} alt={m.name} className="h-full w-full object-cover" />
                )}
                <button
                  type="button"
                  onClick={() => p.onRemove(m.id)}
                  aria-label={`Remove ${m.name}`}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-background/90 text-foreground shadow-soft"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="grid h-20 w-20 place-items-center rounded-2xl border-2 border-dashed border-border text-muted-foreground transition-smooth hover:border-foreground/40 hover:text-foreground"
              aria-label="Add more photos"
            >
              <Camera className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Haleo's read, in place */}
      <AnimatePresence mode="wait">
        {working && (
          <motion.p key="working" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2.5 rounded-2xl bg-secondary/70 px-4 py-3.5 text-[14.5px]">
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />
            {p.status === "uploading" ? "Sending your photos…" : `Haleo is looking at ${p.space}…`}
          </motion.p>
        )}
        {p.status === "error" && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-secondary/70 px-4 py-3.5 text-[14px]">
            <span>{p.readError ?? "We couldn't read your photos just now."} They'll still go with your request.</span>
            <button type="button" onClick={p.onRetry} className="inline-flex items-center gap-1.5 font-medium underline underline-offset-4">
              <RotateCw className="h-3.5 w-3.5" /> Try again
            </button>
          </motion.div>
        )}
        {p.status === "ready" && p.read && (
          <motion.div key="read" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-border bg-card p-5 shadow-soft md:p-6">
            <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-accent-soft-foreground">
              <Sparkles className="h-3.5 w-3.5" /> Haleo's read · from your photos
            </p>
            <QuickRead read={p.read} answers={p.answers} onAnswer={p.onAnswer} who="your contractors" notes={p.readNotes} onAddPhoto={() => input.current?.click()} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* What they'd like fixed */}
      <div>
        <p className="text-[16px] font-medium">Anything you'd like fixed?</p>
        <p className="mt-0.5 text-[13.5px] text-muted-foreground">Tap any that ring true. Optional.</p>
        <div className="mt-3">
          <Chips label="What you'd like fixed" options={p.fixOptions.map((f) => ({ value: f, label: f }))} value={p.fixes} onPick={p.onFix} />
        </div>
        <input
          value={p.note}
          onChange={(e) => p.onNote(e.target.value)}
          placeholder="Or say it in your words (optional)"
          aria-label="In your words"
          className="mt-3 h-12 w-full rounded-xl border border-border bg-background px-4 text-[16px] outline-none transition-smooth placeholder:text-muted-foreground focus:border-foreground"
        />
      </div>
    </div>
  );
}

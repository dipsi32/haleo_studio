// The cover of a home's story. Before a photo, it's an empty frame with a
// line drawing of a house and the story's title already set, waiting for
// its picture: one button, "Add a photo of your home". After, the photo is
// the cover (and the share card's, and the printed keepsake's). The photo
// stays on this device (lib/housePhoto.ts).
import { useRef, useState } from "react";
import { Camera, Loader2, RefreshCw, X } from "lucide-react";
import { track } from "@/lib/analytics";
import { removePhoto, savePhoto } from "@/lib/housePhoto";

const titleCase = (s: string) =>
  s
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());

/** A quiet front elevation, the kind drawn on a permit set. */
export function HouseDrawing({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" vectorEffect="non-scaling-stroke" aria-hidden>
      <path d="M20 182h280" />
      <path d="M58 182V98l102-64 102 64v84" />
      <path d="M40 110 160 34l120 76" />
      <path d="M214 63V38h20v38" />
      <rect x="140" y="128" width="40" height="54" rx="1" />
      <circle cx="172" cy="157" r="1.6" fill="currentColor" stroke="none" />
      <rect x="80" y="118" width="40" height="34" rx="1" />
      <path d="M100 118v34M80 135h40" />
      <rect x="200" y="118" width="40" height="34" rx="1" />
      <path d="M220 118v34M200 135h40" />
      <circle cx="160" cy="84" r="11" />
      <path d="M160 73v22M149 84h22" />
      <path d="M128 182v-6h64v6" opacity=".6" />
    </svg>
  );
}

type Props = {
  street: string;
  zip: string;
  since?: number | null;
  photo: string | null;
  /** "this" for a buyer: it isn't their home yet. */
  whose?: "your" | "this";
  onPhoto: (photo: string | null) => void;
};

export default function HouseCover({ street, zip, since, photo, whose = "your", onPhoto }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const name = titleCase(street);

  const pick = () => {
    track("house_photo_opened", { has_photo: !!photo });
    input.current?.click();
  };

  const picked = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    setProblem(null);
    try {
      const data = await savePhoto(street, zip, file);
      onPhoto(data);
      track("house_photo_added", { replaced: !!photo });
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "We couldn't use that photo.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const clear = () => {
    removePhoto(street, zip);
    onPhoto(null);
    track("house_photo_removed", {});
  };

  return (
    <figure className="relative overflow-hidden rounded-[28px] bg-[#eceee9] shadow-soft">
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => picked(e.target.files?.[0])} />
      <div className="relative aspect-[4/3] w-full sm:aspect-[21/9]">
        {photo ? (
          <>
            <img src={photo} alt={`${name}`} className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          </>
        ) : (
          <>
            <HouseDrawing className="absolute right-[6%] top-[9%] h-[44%] w-auto text-[#a9ada3] sm:right-[8%] sm:h-[62%]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#e2e5de] via-transparent to-transparent" />
          </>
        )}

        <figcaption className={`absolute inset-x-0 bottom-0 p-5 sm:p-7 ${photo ? "text-white" : "text-foreground"}`}>
          <p className={`text-[14px] ${photo ? "text-white/80" : "text-muted-foreground"}`}>The story of</p>
          <p className="font-display text-[clamp(26px,6vw,40px)] font-normal leading-[1.05] tracking-tight">{name}</p>
          {since ? <p className={`mt-1 text-[14px] ${photo ? "text-white/80" : "text-muted-foreground"}`}>On the city's books since {since}</p> : null}
        </figcaption>

        {photo && (
          <div className="absolute right-3 top-3 flex gap-1.5">
            <button
              type="button"
              onClick={pick}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-black/45 px-3.5 text-[13px] font-medium text-white backdrop-blur transition-smooth hover:bg-black/60"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Change
            </button>
            <button
              type="button"
              onClick={clear}
              aria-label="Remove photo"
              className="grid h-10 w-10 place-items-center rounded-full bg-black/45 text-white backdrop-blur transition-smooth hover:bg-black/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
      {!photo && (
        <div className="flex flex-col gap-3 border-t border-black/5 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-[14px] leading-snug text-muted-foreground">{problem ?? whose === "this" ? "Took a photo on the tour? It becomes the cover of this home's story, and it stays on this phone." : "Make it yours. Your photo becomes the cover of its story, and it stays on this phone."}</p>
          <button
            type="button"
            onClick={pick}
            disabled={busy}
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[15px] font-medium text-background transition-smooth hover:bg-foreground/90 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />} Add a photo of {whose} home
          </button>
        </div>
      )}
    </figure>
  );
}

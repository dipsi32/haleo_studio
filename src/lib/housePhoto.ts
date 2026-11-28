// A photo of the home, added by the person looking at it. It becomes the cover
// of the home's story, its share card and the printed keepsake. It never
// leaves the device: it's shrunk in the browser and kept in localStorage,
// keyed by the address, so no upload, no account and nothing to moderate.

const PREFIX = "haleo:home-photo:";
/** The longest side, in pixels, after shrinking. Sharp on a phone, small to store. */
export const MAX_SIDE = 1200;
const QUALITY = 0.82;

/** One key per home, whatever way the address was typed. */
export function photoKey(street: string, zip: string): string {
  const s = street
    .toLowerCase()
    .replace(/[.,#]/g, " ")
    .replace(/\b(avenue)\b/g, "ave")
    .replace(/\b(street)\b/g, "st")
    .replace(/\b(drive)\b/g, "dr")
    .replace(/\b(road)\b/g, "rd")
    .replace(/\b(court)\b/g, "ct")
    .replace(/\b(lane)\b/g, "ln")
    .replace(/\b(boulevard)\b/g, "blvd")
    .replace(/\b(place)\b/g, "pl")
    .replace(/\b(way)\b/g, "way")
    .replace(/\s+/g, " ")
    .trim();
  return `${PREFIX}${s}|${zip.trim().slice(0, 5)}`;
}

/** The size to draw at: never larger than the original, longest side at most MAX_SIDE. */
export function fitSize(w: number, h: number, max = MAX_SIDE): { w: number; h: number } {
  if (w <= 0 || h <= 0) return { w: 0, h: 0 };
  const scale = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * scale), h: Math.round(h * scale) };
}

export function loadPhoto(street: string, zip: string): string | null {
  try {
    return localStorage.getItem(photoKey(street, zip));
  } catch {
    return null;
  }
}

export function removePhoto(street: string, zip: string): void {
  try {
    localStorage.removeItem(photoKey(street, zip));
  } catch {
    /* storage blocked: nothing kept, nothing to remove */
  }
}

/** Shrink a picked image and keep it for this home. Resolves to the stored data URL. */
export async function savePhoto(street: string, zip: string, file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("That file isn't a photo. Pick a JPEG, PNG or HEIC from your photos.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("We couldn't open that photo. Try a JPEG or PNG."));
      el.src = url;
    });
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);
    const data = canvas.toDataURL("image/jpeg", QUALITY);
    try {
      localStorage.setItem(photoKey(street, zip), data);
    } catch {
      /* storage full or blocked: still show it for this visit */
    }
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

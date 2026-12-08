/**
 * A San José permit number as people type it ("2026 128256 dw", "2026-128256-DW ")
 * → the city's form, "2026-128256-DW". Null when it isn't one.
 */
export const permitNumber = (raw: string): string | null => {
  const m = /^\s*(\d{4})\s*[-–\s]\s*(\d{3,7})\s*[-–\s]\s*([a-z]{2})\s*$/i.exec(raw);
  return m ? `${m[1]}-${m[2]}-${m[3].toUpperCase()}` : null;
};

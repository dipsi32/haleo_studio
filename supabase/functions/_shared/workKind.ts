// What kind of work a permit is, in the words a homeowner uses: our read of
// the city's description. Pure, shared by the app (src/lib/houseReport.ts)
// and the permit import (fetch-sj-permits), so a contractor's "specialty" and
// the app's shortlists read a permit the same way.

// The city files almost any work on a house under the subtype
// "Additions/Alterations" (solar, foundation repair, a new meter). On its own it
// says nothing about the work, so it never makes a permit a remodel or an
// addition. A description that says "addition" or "alteration" still counts.
const CATCH_ALL = /additions\/alterations/gi;

export const KINDS: [string, RegExp][] = [
  ["Solar", /solar|photovolt|\bpv\b|\bpvsf\b|\bess\b|storage battery/i],
  ["Roof", /re-?roof|roof/i],
  ["Kitchen", /kitchen/i],
  ["Bathroom", /bath/i],
  ["ADU or addition", /\badu\b|accessory dwelling|\baddition(?!s?\/alteration)|garage conv/i],
  ["EV charger or panel", /ev charg|electric vehicle|\bevcs\b|panel upgrade|service upgrade|main panel/i],
  ["Heating and cooling", /hvac|furnace|heat pump|a\/c|air cond|mechanical|split system/i],
  ["Water heater", /water heater/i],
  ["Windows and doors", /window|door/i],
  ["Pool or spa", /pool|spa\b/i],
  ["Plumbing", /plumb|sewer|repipe/i],
  ["Electrical", /electric|\bmeter\b/i],
  ["Remodel", /remodel|alteration|add\s*\/\s*alt|wall removal|interior|reconfig|\bdemo\b|demolition|rebuild|tenant improvement|\bti\b/i],
];

export const workKind = (p: { description?: string | null; subtype?: string | null; type?: string | null }): string => {
  const hay = `${p.description ?? ""} ${p.subtype ?? ""} ${p.type ?? ""}`.replace(CATCH_ALL, " ");
  return KINDS.find(([, re]) => re.test(hay))?.[0] ?? "Other work";
};

/** Installing equipment, as opposed to building or changing the house itself. */
export const EQUIPMENT = new Set(["Solar", "EV charger or panel", "Heating and cooling", "Water heater", "Pool or spa", "Electrical", "Plumbing"]);

// The directory's one-word specialty for each kind of work.
const SPECIALTY: Record<string, string> = {
  Solar: "Solar",
  Roof: "Roofing",
  Kitchen: "Kitchen",
  Bathroom: "Bathroom",
  "ADU or addition": "Additions",
  "EV charger or panel": "Electrical",
  Electrical: "Electrical",
  "Heating and cooling": "HVAC",
  "Water heater": "Plumbing",
  Plumbing: "Plumbing",
  "Windows and doors": "Windows and doors",
  "Pool or spa": "Pools",
  Remodel: "Remodel",
};

/**
 * A contractor's specialty: the kind of work most of their permits are for.
 * "General" when nothing stands out (no specialty is at least a third of what
 * we can read). Mirrored in SQL by migration 20261209120000_contractor_specialty.sql.
 */
export const specialtyOf = (permits: { description?: string | null; subtype?: string | null; type?: string | null }[]): string => {
  const counts = new Map<string, number>();
  let read = 0;
  for (const p of permits) {
    const k = SPECIALTY[workKind(p)];
    if (!k) continue;
    read++;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return top && top[1] / read >= 1 / 3 ? top[0] : "General";
};

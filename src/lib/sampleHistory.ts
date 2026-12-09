// A made-up home, for "See a sample home's history": what a home's full
// history looks like (permits, inspection notes, the city's documents)
// without showing anyone's real house. Every name, number and address here is
// invented, and the page says so. Shaped like the real record (RecordRow), so
// the sample is drawn by the same component as the real thing.
import type { RecordRow } from "./homeRecord";

/** A made-up address on a made-up street: a sample looks like the real thing, and points at no one. */
export const SAMPLE_HOME = { place: "123 Sample St", area: "San José · three bedrooms, built 1962" };

const row = (r: Omit<RecordRow, "signoffs" | "contractors" | "detail"> & { detail: Partial<RecordRow["detail"]> & Pick<RecordRow["detail"], "inspections"> }): RecordRow => ({
  ...r,
  signoffs: [],
  contractors: r.contractor ? [r.contractor] : [],
  detail: { type: null, description: null, issued: null, finaled: null, valuation: null, applied: null, expires: null, ...r.detail },
});

const doc = (id: string, kind: string, date: string) => ({ id, kind, category: null, date, url: "" });

export const SAMPLE_ROWS: RecordRow[] = [
  row({
    permit: "2025-000412-RS",
    year: 2025,
    what: "Addition and kitchen remodel",
    state: "finaled",
    stateLabel: "Finished and signed off",
    contractor: "Example Builders (sample)",
    detail: {
      description: "Add 280 sq ft family room at rear. Remodel kitchen: relocate sink, new circuits, new range hood duct.",
      issued: "2025-02-11",
      finaled: "2025-09-30",
      inspections: [
        { label: "Foundation", status: "Passed" },
        { label: "Framing", status: "Passed" },
        { label: "Electrical rough", status: "Passed" },
        { label: "Insulation", status: "Passed" },
        { label: "Final", status: "Passed" },
      ],
    },
    docs: [doc("s1", "Permit", "2025-02-11"), doc("s2", "Approved plans", "2025-02-11"), doc("s3", "Inspection notice", "2025-09-30")],
  }),
  row({
    permit: "2016-003118-RS",
    year: 2016,
    what: "Reroof",
    state: "expired",
    stateLabel: "Expired, never signed off",
    contractor: "Example Roofing (sample)",
    detail: {
      description: "Tear off and reroof, composition shingle, 24 squares.",
      issued: "2016-06-03",
      inspections: [
        { label: "Sheathing", status: "Passed" },
        { label: "Final", status: "Never requested" },
      ],
    },
    docs: [doc("s4", "Permit", "2016-06-03")],
  }),
  row({
    permit: "2015-007760-RS",
    year: 2015,
    what: "Rooftop solar",
    state: "finaled",
    stateLabel: "Finished and signed off",
    contractor: "Example Solar (sample)",
    detail: {
      description: "Install 5.2 kW rooftop solar, 16 panels, with a main panel upgrade.",
      issued: "2015-04-20",
      finaled: "2015-05-14",
      inspections: [{ label: "Electrical final", status: "Passed" }],
    },
    docs: [doc("s5", "Permit", "2015-04-20"), doc("s6", "Inspection notice", "2015-05-14")],
  }),
  row({
    permit: "2004-021553-RS",
    year: 2004,
    what: "Water heater replacement",
    state: "finaled",
    stateLabel: "Finished and signed off",
    contractor: null,
    detail: { description: "Replace 40 gal gas water heater, same location.", issued: "2004-11-02", finaled: "2004-11-09", inspections: [{ label: "Plumbing final", status: "Passed" }] },
    docs: [doc("s7", "Permit", "2004-11-02")],
  }),
  row({
    permit: "1962-000881",
    year: 1962,
    what: "New single-family home",
    state: "finaled",
    stateLabel: "Finished and signed off",
    contractor: null,
    detail: { description: "New dwelling, 3 bedrooms, attached garage.", inspections: [] },
    docs: [doc("s8", "Permit card", "1962-03-15")],
  }),
];

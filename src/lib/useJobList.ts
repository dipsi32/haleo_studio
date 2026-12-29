// The job list's state, remembered per home in this browser. It starts once with what's
// due (startingList); after that it's theirs: nothing is re-added once they've removed it.
import { useCallback, useEffect, useState } from "react";
import { track } from "./analytics";
import type { JobItem } from "./jobList";

export type JobListApi = {
  items: JobItem[];
  has: (key: string) => boolean;
  toggle: (item: JobItem, where: string) => void;
  remove: (key: string) => void;
};

const keyFor = (home: string) => `haleo.jobs.${home}`;

type Saved = { items: JobItem[]; seeded: boolean };

const load = (home: string): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(keyFor(home)) ?? "null");
    return v && Array.isArray(v.items) ? (v as Saved) : null;
  } catch {
    return null;
  }
};

export function useJobList(home: string, start: JobItem[] | null): JobListApi {
  const [state, setState] = useState<Saved>(() => load(home) ?? { items: [], seeded: false });

  // Seed once, when the record is in and we know what's due.
  useEffect(() => {
    if (state.seeded || !start) return;
    setState({ items: start.map((i) => ({ ...i, suggested: true })), seeded: true });
    if (start.length) track("history_joblist_started", { items: start.length, keys: start.map((i) => i.key).join(",") });
  }, [start, state.seeded]);

  useEffect(() => {
    try {
      localStorage.setItem(keyFor(home), JSON.stringify(state));
    } catch {
      /* private window: the list lives for this visit */
    }
  }, [home, state]);

  const has = useCallback((key: string) => state.items.some((i) => i.key === key), [state.items]);
  const toggle = useCallback(
    (item: JobItem, where: string) => {
      const on = state.items.some((i) => i.key === item.key);
      track(on ? "history_joblist_removed" : "history_joblist_added", { key: item.key, kind: item.kind, where, items: state.items.length + (on ? -1 : 1) });
      setState((s) => ({ ...s, seeded: true, items: on ? s.items.filter((i) => i.key !== item.key) : [...s.items.filter((i) => i.key !== item.key), { ...item, suggested: false }] }));
    },
    [state.items],
  );
  const remove = useCallback(
    (key: string) => {
      track("history_joblist_removed", { key, where: "list", items: state.items.length - 1 });
      setState((s) => ({ ...s, items: s.items.filter((i) => i.key !== key) }));
    },
    [state.items.length],
  );
  return { items: state.items, has, toggle, remove };
}

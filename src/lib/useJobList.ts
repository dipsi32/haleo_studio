// The job list's state, kept with the home's desk (useHomeDesk: the account, and this
// browser). It starts once with what's due (startingList); after that it's theirs:
// nothing is re-added once they've removed it.
import { useCallback, useEffect } from "react";
import { track } from "./analytics";
import type { JobItem } from "./jobList";
import type { DeskApi } from "./useHomeDesk";

export type JobListApi = {
  items: JobItem[];
  has: (key: string) => boolean;
  toggle: (item: JobItem, where: string) => void;
  remove: (key: string) => void;
};

export function useJobList(desk: DeskApi, start: JobItem[] | null): JobListApi {
  const { ready, setJobs } = desk;
  const { jobs: items, jobsSeeded } = desk.desk;

  // Seed once, when what they kept has loaded and we know what's due.
  useEffect(() => {
    if (!ready || jobsSeeded || !start) return;
    setJobs(start.map((i) => ({ ...i, suggested: true })), true);
    if (start.length) track("history_joblist_started", { items: start.length, keys: start.map((i) => i.key).join(",") });
  }, [ready, jobsSeeded, start, setJobs]);

  const has = useCallback((key: string) => items.some((i) => i.key === key), [items]);
  const toggle = useCallback(
    (item: JobItem, where: string) => {
      const on = items.some((i) => i.key === item.key);
      track(on ? "history_joblist_removed" : "history_joblist_added", { key: item.key, kind: item.kind, where, items: items.length + (on ? -1 : 1) });
      setJobs(on ? items.filter((i) => i.key !== item.key) : [...items.filter((i) => i.key !== item.key), { ...item, suggested: false }]);
    },
    [items, setJobs],
  );
  const remove = useCallback(
    (key: string) => {
      track("history_joblist_removed", { key, where: "list", items: items.length - 1 });
      setJobs(items.filter((i) => i.key !== key));
    },
    [items, setJobs],
  );
  return { items, has, toggle, remove };
}

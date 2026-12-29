// Loads and saves a home's desk (lib/homeDesk.ts) with the owner's account, so the job
// list, who they asked and what they sent are there on any device, next time. Saves are
// batched a moment after each change. A browser that kept these before the account did
// hands them over once. Without a session (or before it loads) it works from this
// browser alone, as before.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { addEntry, EMPTY_DESK, fromLocal, readDesk, type Desk, type DeskEntry } from "./homeDesk";
import type { JobItem } from "./jobList";

export type DeskApi = {
  desk: Desk;
  /** Loaded (from the account, or this browser): safe to start the job list. */
  ready: boolean;
  /** The desk as it was when they opened the page: "where you left off" reads this, so it holds still while they act. */
  opened: Desk | null;
  setJobs: (items: JobItem[], seeded?: boolean) => void;
  setIntent: (intent: string) => void;
  log: (e: DistributiveOmit<DeskEntry, "at">) => void;
};
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

const LOCAL_JOBS = (home: string) => `haleo.jobs.${home}`;
const LOCAL_REQUEST = (home: string) => `haleo:quote-request:${home}`;
const readLocal = <T,>(key: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
};

type Table = {
  select: (c: string) => { eq: (k: string, v: string) => { maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: unknown }> } };
  upsert: (row: Record<string, unknown>, o: { onConflict: string }) => Promise<{ error: unknown }>;
};
// home_desk isn't in the generated types yet.
const table = () => (supabase.from.bind(supabase) as unknown as (t: string) => Table)("home_desk");

export function useHomeDesk(o: { on: boolean; home: string; street: string; zip: string }): DeskApi {
  const { on, home, street, zip } = o;
  const [desk, setDesk] = useState<Desk>(EMPTY_DESK);
  const [ready, setReady] = useState(false);
  const [opened, setOpened] = useState<Desk | null>(null);
  const user = useRef<string | null>(null);
  const dirty = useRef(false);

  useEffect(() => {
    if (!on) return;
    let alive = true;
    (async () => {
      const local = fromLocal(readLocal(LOCAL_JOBS(home)), readLocal(LOCAL_REQUEST(home)));
      const { data: s } = await supabase.auth.getSession();
      const uid = s.session?.user?.id ?? null;
      let saved: Desk | null = null;
      if (uid) {
        const { data, error } = await table().select("jobs, jobs_seeded, intent, log").eq("address_key", home).maybeSingle();
        if (!error) saved = readDesk(data);
        user.current = error ? null : uid;
      }
      if (!alive) return;
      const start = saved ?? local ?? EMPTY_DESK;
      setDesk(start);
      setOpened(start);
      setReady(true);
      // Hand this browser's copy to the account, once.
      if (!saved && local && user.current) dirty.current = true;
    })();
    return () => {
      alive = false;
    };
  }, [on, home]);

  // Save a moment after the last change: to the account, and to this browser as a fallback.
  useEffect(() => {
    if (!ready || !dirty.current) return;
    const t = setTimeout(async () => {
      dirty.current = false;
      try {
        localStorage.setItem(LOCAL_JOBS(home), JSON.stringify({ items: desk.jobs, seeded: desk.jobsSeeded }));
      } catch {
        /* private window */
      }
      if (!user.current) return;
      const { error } = await table().upsert(
        {
          user_id: user.current,
          address_key: home,
          street: street.slice(0, 200),
          zip: zip.slice(0, 10),
          jobs: desk.jobs,
          jobs_seeded: desk.jobsSeeded,
          intent: desk.intent,
          log: desk.log,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,address_key" },
      );
      // Try again with the next change; nothing they did is lost from the page meanwhile.
      if (error) dirty.current = true;
    }, 600);
    return () => clearTimeout(t);
  }, [desk, ready, home, street, zip]);

  const change = useCallback((f: (d: Desk) => Desk) => {
    dirty.current = true;
    setDesk(f);
  }, []);
  const setJobs = useCallback((items: JobItem[], seeded = true) => change((d) => ({ ...d, jobs: items, jobsSeeded: seeded || d.jobsSeeded })), [change]);
  const setIntent = useCallback((intent: string) => change((d) => (d.intent === intent ? d : { ...d, intent })), [change]);
  const log = useCallback(
    (e: DistributiveOmit<DeskEntry, "at">) => change((d) => ({ ...d, log: addEntry(d.log, { ...e, at: new Date().toISOString() } as DeskEntry) })),
    [change],
  );
  return { desk, ready, opened, setJobs, setIntent, log };
}

/** The history page provides its desk; anything inside can note what they did. Null elsewhere (the report, the shortlist). */
export const DeskContext = createContext<DeskApi | null>(null);
export const useDesk = () => useContext(DeskContext);

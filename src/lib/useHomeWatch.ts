// A bought history, kept current (docs/home-history-updates.md): on each visit,
// remember what the city's file shows now and hand back what changed since the
// last visit. Only on the city's full file, never the open-data fallback, so a
// slow portal can't read as permits disappearing.
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { homeKey } from "@/lib/billing";
import type { CityPermit } from "@/lib/cityRecord";
import {
  changesSince,
  snapshotOf,
  type HomeChange,
  type SnapPermit,
} from "../../supabase/functions/_shared/homeChanges";
import type { Json } from "@/integrations/supabase/types";

export type HomeWatch = {
  /** Their first visit since buying: nothing to compare yet. */
  first: boolean;
  seenAt: string | null;
  changes: HomeChange[];
  /** The weekly email is on. */
  notify: boolean;
  /** We have an address to write to (a guest session may not). */
  canEmail: boolean;
};

type Seen = {
  first: boolean;
  seen_at?: string;
  permits?: SnapPermit[];
  notify: boolean;
  email: boolean;
} | null;

export function useHomeWatch(o: {
  on: boolean;
  street: string;
  zip: string;
  permits: CityPermit[] | null;
}) {
  const [watch, setWatch] = useState<HomeWatch | null>(null);
  const done = useRef<string | null>(null);
  const key = homeKey(o.street, o.zip);

  useEffect(() => {
    if (!o.on || !o.permits || done.current === key) return;
    done.current = key;
    const now = snapshotOf(o.permits);
    (async () => {
      const { data, error } = await supabase.rpc("record_home_seen", {
        p_address_key: key,
        p_street: o.street,
        p_zip: o.zip,
        p_permits: now as unknown as Json,
      });
      const seen = data as Seen;
      if (error || !seen) return;
      const changes = seen.first ? [] : changesSince(seen.permits ?? [], now, seen.seen_at);
      setWatch({
        first: seen.first,
        seenAt: seen.seen_at ?? null,
        changes,
        notify: seen.notify,
        canEmail: seen.email,
      });
      if (!seen.first)
        track("history_changes_shown", {
          changes: changes.length,
          kinds: [...new Set(changes.map((c) => c.kind))].join(","),
        });
    })();
  }, [o.on, o.permits, o.street, o.zip, key]);

  const setNotify = async (on: boolean) => {
    setWatch((w) => (w ? { ...w, notify: on } : w));
    const { error } = await supabase.rpc("set_home_updates", {
      p_address_key: key,
      p_on: on,
    });
    if (error) setWatch((w) => (w ? { ...w, notify: !on } : w));
    else track("history_updates_toggled", { on });
  };

  return { watch, setNotify };
}

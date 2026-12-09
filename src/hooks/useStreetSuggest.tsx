// The address box's suggestions: type "1532 Ch" and pick "1532 Cherry Ave,
// 95125" from San José's own address list. One tap fills the street and the
// ZIP, exactly as the city files the record. Works with any input: spread
// `inputProps` on it and render `list` right after it, inside a `relative` box.
// The list comes from address-suggest, asked once per house number and kept
// for the visit; narrowing by street happens here, as they type.
import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import { Loader2, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { matchSuggestions, typedNumber, type AddressSuggestion } from "../../supabase/functions/_shared/addressSuggest";

export type { AddressSuggestion };

const lists = new Map<string, Promise<AddressSuggestion[]>>();
const listFor = (num: string) => {
  let p = lists.get(num);
  if (!p) {
    p = supabase.functions
      .invoke("address-suggest", { body: { number: num } })
      .then(({ data }) => ((data as { addresses?: AddressSuggestion[] } | null)?.addresses ?? []))
      .catch(() => []);
    // A failed read can be tried again on the next keystroke.
    p.then((l) => !l.length && lists.delete(num));
    lists.set(num, p);
  }
  return p;
};

export function useStreetSuggest(value: string, onPick: (s: AddressSuggestion) => void, where: string) {
  const id = useId();
  const num = typedNumber(value);
  const [list, setList] = useState<{ num: string; items: AddressSuggestion[] } | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    if (!num || list?.num === num) return;
    let alive = true;
    listFor(num).then((items) => alive && setList({ num, items }));
    return () => {
      alive = false;
    };
  }, [num, list?.num]);

  const matches = useMemo(() => (list && list.num === num ? matchSuggestions(list.items, value) : []), [list, num, value]);
  const typing = !!num && /[a-z]/i.test(value.replace(/^\s*\d+[a-z]?\s*/i, ""));
  const waiting = typing && list?.num !== num;
  const shown = open && typing && (matches.length > 0 || waiting);

  useEffect(() => {
    setActive(-1);
  }, [value]);

  const pick = (s: AddressSuggestion) => {
    track("address_suggestion_picked", { where, zip: !!s.zip });
    setOpen(false);
    onPick(s);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!shown || !matches.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? matches.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(matches[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const inputProps = {
    role: "combobox" as const,
    "aria-autocomplete": "list" as const,
    "aria-expanded": shown,
    "aria-controls": `${id}-list`,
    "aria-activedescendant": shown && active >= 0 ? `${id}-${active}` : undefined,
    onKeyDown,
    onFocus: () => setOpen(true),
    onBlur: () => setOpen(false),
    onInput: () => setOpen(true),
  };

  const listEl = shown ? (
    <ul
      id={`${id}-list`}
      role="listbox"
      aria-label="San José addresses"
      className="absolute left-0 top-full z-40 mt-1.5 w-max min-w-full max-w-[calc(100vw-2.5rem)] overflow-hidden rounded-2xl border border-border bg-white py-1 text-left shadow-[0_18px_40px_-18px_rgba(20,24,20,0.35)]"
    >
      {waiting && !matches.length ? (
        <li className="flex min-h-[48px] items-center gap-2 px-4 text-[14px] text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Finding addresses…
        </li>
      ) : (
        matches.map((s, i) => (
          <li
            key={`${s.street}|${s.zip}`}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            // Before the input's blur, so the tap lands.
            onMouseDown={(e) => {
              e.preventDefault();
              pick(s);
            }}
            onMouseEnter={() => setActive(i)}
            className={`flex min-h-[48px] cursor-pointer items-center gap-3 px-4 py-2 ${i === active ? "bg-secondary" : ""}`}
          >
            <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-semibold text-foreground">{s.street}</span>
              <span className="block text-[13px] text-muted-foreground">San José{s.zip ? `, ${s.zip}` : ""}</span>
            </span>
          </li>
        ))
      )}
      <li aria-hidden className="border-t border-border px-4 pb-1.5 pt-2 text-[11px] text-muted-foreground">
        From the City of San José's address records
      </li>
    </ul>
  ) : null;

  return { inputProps, list: listEl };
}

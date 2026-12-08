// /house for a home outside San José's city limits: Haleo reads the City of
// San José's records, so there's nothing for us to read yet. Say so plainly,
// say why (their city keeps its own records; county pockets file with the
// county), and take their spot on the list. Each spot is a city vote, the
// same board as /next, which is how we choose where to go next.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { track } from "@/lib/analytics";
import { cityKey, stateForZip, tidyCity } from "@/lib/cityNext";

type Props = {
  street: string;
  zip: string;
  /** The city or county, when we know it. */
  city: string | null;
  /** Unincorporated county land with a San José-looking address. */
  county: boolean;
  /** How we knew: the ZIP alone, or the Census reading of the address. */
  why: "zip" | "place";
  /** Open the address form again ("Check the address"). */
  onRetry?: () => void;
};

export default function OutsideSanJose({ zip, city, county, why, onRetry }: Props) {
  const [email, setEmail] = useState("");
  const [town, setTown] = useState(city ?? "");
  const [busy, setBusy] = useState(false);
  const [sorry, setSorry] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const place = city ?? "your city";

  useEffect(() => {
    track("house_outside_shown", { zip, why, county, known: !!city });
  }, [zip, why, county, city]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = tidyCity(town);
    if (name.length < 2) return setSorry("Which city is the home in?");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) return setSorry("That email doesn't look right. Mind checking it?");
    setSorry(null);
    setBusy(true);
    const state = stateForZip(zip) ?? null;
    const { error } = await supabase.from("city_votes" as never).insert({
      city: name,
      state,
      city_key: cityKey(name, state),
      zip: /^\d{5}$/.test(zip) ? zip : null,
      email: email.trim(),
      role: "homeowner",
      source: "house_outside",
    } as never);
    setBusy(false);
    // 23505: this email is already on the list for this city.
    if (error && error.code !== "23505") return setSorry("That didn't go through. Try once more?");
    track("city_vote_cast", { state, has_email: true, role: "homeowner", from: "house_outside" });
    setSaved(name);
  };

  const field = "min-h-[48px] min-w-0 rounded-xl border border-input bg-background px-3.5 text-[16px] outline-none focus:border-foreground";

  return (
    <section aria-labelledby="outside-title" className="rounded-3xl border border-border bg-card p-5 shadow-soft md:p-7">
      <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">San José homes only, for now</p>
      <h2 id="outside-title" className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em]">
        {county ? (
          <>
            This home is on county land. <span className="text-muted-foreground">Its permits aren't San José's.</span>
          </>
        ) : city ? (
          <>
            This home is in {city}. <span className="text-muted-foreground">We're only in San José so far.</span>
          </>
        ) : (
          <>
            This home is outside San José. <span className="text-muted-foreground">We're only there so far.</span>
          </>
        )}
      </h2>
      <p className="mt-3 text-[16px] leading-snug text-foreground/80">
        {county
          ? `It has a San José address, but it sits in one of the county's unincorporated pockets, so its permits are filed with ${city ?? "the county"}, not the city. Haleo is piloting with the City of San José's records, and the county's aren't in yet.`
          : `Haleo is piloting in San José, where we've read the city's permit records one by one. ${city ? `${city} keeps its own records, and we haven't read them yet.` : "Your city keeps its own records, and we haven't read them yet."}`}
      </p>

      {saved ? (
        <div className="mt-5 rounded-2xl bg-secondary/60 p-4">
          <p className="flex items-start gap-2 text-[15px] font-semibold leading-snug">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-sage" strokeWidth={2.75} /> You're on the list for {saved}.
          </p>
          <p className="mt-1 pl-6 text-[14px] leading-snug text-muted-foreground">We'll write once, when Haleo reaches {saved}. Nothing else.</p>
          <Link to="/next" className="hit mt-2 ml-6 inline-flex items-center gap-1 text-[14px] font-semibold underline-offset-4 hover:underline">
            See which cities are next <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-5 text-[16px] font-semibold leading-snug">Want it for {county ? "this home" : place}? Save your spot.</p>
          <p className="mt-1 text-[14px] leading-snug text-muted-foreground">We'll write once, when it's ready. Every request goes on the board we use to pick the next city.</p>
          <form onSubmit={save} className={`mt-3 grid gap-2 ${city ? "sm:grid-cols-[1fr_auto]" : "sm:grid-cols-[10rem_1fr_auto]"}`}>
            {!city && (
              <>
                <label className="sr-only" htmlFor="outside-city">City</label>
                <input id="outside-city" className={field} placeholder="City" autoComplete="address-level2" value={town} onChange={(e) => setTown(e.target.value)} />
              </>
            )}
            <label className="sr-only" htmlFor="outside-email">Your email</label>
            <input id="outside-email" className={field} type="email" required autoComplete="email" inputMode="email" placeholder="you@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="submit" disabled={busy} className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-foreground px-5 text-[15px] font-semibold text-background transition-smooth hover:bg-foreground/90 disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save my spot
            </button>
          </form>
          {sorry && <p className="mt-2 text-[14px] text-foreground/80">{sorry}</p>}
        </>
      )}

      <p className="mt-5 text-[13px] leading-snug text-muted-foreground">
        Typed it wrong, or it's a San José home?{" "}
        <button
          type="button"
          onClick={() => {
            track("house_outside_retry", { why });
            if (onRetry) return onRetry();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="font-semibold text-foreground underline-offset-4 hover:underline"
        >
          Check the address
        </button>
        .
      </p>
    </section>
  );
}

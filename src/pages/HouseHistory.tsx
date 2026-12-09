// The home's full history, unlocked (Homeowner Permit Unlock): every permit,
// every inspection note, and a link to every document the city holds, on one
// page that downloads as one PDF in one click. Before the unlock, the same
// page shows what's waiting (HistoryUnlock). Access is the server's call
// (has_home_access); after Stripe, the webhook can take a few seconds, so a
// return with ?paid=1 checks again until it lands.
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Download, Loader2 } from "lucide-react";
import Logo from "@/components/Logo";
import HistoryUnlock from "@/components/find/HistoryUnlock";
import { NextSteps } from "@/components/house/HouseLead";
import PlanWork from "@/components/house/PlanWork";
import HistoryRows from "@/components/house/HistoryRows";
import { shortlistUrl } from "@/lib/homeGateway";
import { projectAskUrl } from "@/lib/projectScope";
import { useAuth } from "@/context/AuthContext";
import { track } from "@/lib/analytics";
import { hasHomeAccess } from "@/lib/billing";
import { historyCounts } from "@/lib/findFlow";
import { houseAddress, isSanJoseZip, looksLikeStreet } from "@/lib/houseLookup";
import { houseReport } from "@/lib/houseReport";
import { useHomeData } from "@/lib/useHomeData";


export default function HouseHistory() {
  const [params] = useSearchParams();
  const street = params.get("street") ?? "";
  const zip = params.get("zip") ?? "";
  const paid = params.get("paid") === "1";
  // A buyer or seller: what to ask, or what to close out, leads their copy.
  const qAs = params.get("as");
  const as = qAs === "buyer" || qAs === "seller" ? qAs : null;
  const navigate = useNavigate();
  const ok = looksLikeStreet(street) && isSanJoseZip(zip);
  const address = useMemo(() => (ok ? houseAddress(street, zip) : undefined), [ok, street, zip]);
  const data = useHomeData(address);
  const r = useMemo(
    () => (address ? houseReport({ street, zip, signal: data.signal, parcel: data.parcel, inspections: data.inspections, reader: as === "buyer" ? "deal" : "owner" }) : null),
    [address, street, zip, data.signal, data.parcel, data.inspections, as],
  );
  const rows = r?.rows ?? [];
  const steps = (r?.steps ?? []).filter((x) => !(as === "seller" && x.action.kind === "project"));
  const ready = !!address && (data.settled || !!(data.parcel && data.cityDone));
  const { user, loading } = useAuth();
  const member = !!user && !user.is_anonymous;
  const [access, setAccess] = useState<boolean | null>(null);

  // Theirs? Back from paying, the webhook may still be on its way: ask again for a little while.
  useEffect(() => {
    if (loading) return;
    if (!member || !ok) return setAccess(false);
    let alive = true;
    let tries = 0;
    const check = async () => {
      const yes = await hasHomeAccess(street, zip);
      if (!alive) return;
      if (yes || !paid || ++tries >= 10) return setAccess(yes);
      setTimeout(check, 2500);
    };
    check();
    return () => {
      alive = false;
    };
  }, [loading, member, ok, street, zip, paid]);

  useEffect(() => {
    if (access) track("house_history_opened", { from: paid ? "paid" : "return", permits: rows.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [access]);

  if (!ok)
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <p className="font-display text-[26px] font-normal">Look up a San José address first.</p>
        <Link to="/house" className="mt-4 inline-block underline underline-offset-4">
          Look up a house
        </Link>
      </main>
    );

  const inspections = rows.reduce((n, x) => n + (x.detail?.inspections?.length ?? 0), 0);
  const docs = rows.reduce((n, x) => n + x.docs.length, 0);
  const since = rows.reduce<number | null>((m, x) => (x.year && (!m || x.year < m) ? x.year : m), null);
  const place = street.trim().replace(/\s+/g, " ").toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());
  const download = () => {
    track("house_history_downloaded", { permits: rows.length, docs });
    window.print();
  };

  return (
    <div className="min-h-screen bg-cream print:bg-white">
      <style>{`@page { size: letter; margin: 0.5in; } @media print { html, body { background: #fff; } }`}</style>
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4 sm:px-6 print:hidden">
        <Logo />
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-24 sm:px-6 print:max-w-none print:px-0">
        {access === null ? (
          <p className="mt-10 flex items-center gap-2 text-[15px] text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {paid ? "Confirming your payment…" : "Opening your home's history…"}
          </p>
        ) : !access ? (
          <div className="mt-4">
            {paid && <p className="mb-4 rounded-2xl bg-card p-4 text-[14px] shadow-soft">Your payment is still on its way to us. Refresh in a minute; if it doesn't show, write to us and we'll sort it out.</p>}
            <HistoryUnlock street={street} zip={zip} rows={rows} reading={!ready} as={as} from="history" />
          </div>
        ) : (
          <>
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-accent-soft-foreground">Your home's history · City of San José records</p>
            <h1 className="mt-2 font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] md:text-[26px]">{place}</h1>
            <p className="mt-2 text-[16px] text-foreground/75">
              {ready ? `${historyCounts({ permits: rows.length, inspections, docs, since })}.` : "Reading the city's record…"} Read {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.
            </p>
            <button
              type="button"
              onClick={download}
              disabled={!ready}
              className="mt-5 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 text-[16px] font-semibold text-background shadow-lift transition-smooth hover:bg-foreground/90 disabled:opacity-50 sm:w-auto print:hidden"
            >
              <Download className="h-4 w-4" /> Download everything (PDF)
            </button>
            <p className="mt-2 text-[12px] text-muted-foreground print:hidden">Every permit and inspection note in one file, with a link to each of the city's documents.</p>

            {as && ready && steps.length > 0 && (
              <div className="mt-8 print:break-inside-avoid">
                <NextSteps
                  title={as === "buyer" ? "What to ask before you offer" : "Before you list"}
                  sub={as === "buyer" ? "From this home's record, each written for you to send to the seller or their agent." : "Close these out on your schedule, so they don't come up for the first time in escrow."}
                  steps={steps}
                  onProject={() => navigate(projectAskUrl(street, zip))}
                  onCheck={(name) => navigate(shortlistUrl({ name, project: null, zip }))}
                />
              </div>
            )}

            <HistoryRows rows={rows} />
            {/* They've read the whole record. If work is next, the address comes with them. */}
            {ready && as !== "seller" && <PlanWork street={street} zip={zip} rows={rows} />}
            <p className="mt-8 text-[12px] text-muted-foreground">From the City of San José's permit records, read by Haleo. Haleo doesn't vet, endorse or rate anyone. haleo.studio</p>
          </>
        )}
      </main>
    </div>
  );
}

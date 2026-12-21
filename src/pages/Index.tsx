// The homepage (docs/homepage.md, "Sixteenth pass"). With no ?for= intent it's the Landing
// page (src/components/home/Landing.tsx, words in src/lib/landingCopy.ts): the address box
// for the $4.99 black box, the $49 hiring kit, fair questions. A sample opens in a new tab
// (/sample-briefing). A project (?for=project) goes to its own conversation (ProjectAsk,
// then /find: docs/find-flow.md). ?for=buy|sell open the address step (src/lib/homeIntent.ts).
// The answer lives in the URL, so Back returns here and a link can open straight at one answer.
import { useLayoutEffect, useRef } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { track } from "@/lib/analytics";
import SiteHeader from "@/components/SiteHeader";
import { INTENT_COPY, parseIntent, type Intent } from "@/lib/homeIntent";
import ProjectAsk from "@/components/find/ProjectAsk";
import AddressStep from "@/components/home/AddressStep";
import Landing from "@/components/home/Landing";

/** A home they came here from (/house/history, or Back from /find): its address, so we don't ask again. */
const knownHome = (p: URLSearchParams) => {
  const street = p.get("street")?.trim() ?? "";
  const zip = p.get("zip")?.trim() ?? "";
  return street && /^\d{5}$/.test(zip) ? { street, zip } : undefined;
};

const Index = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const intent = parseIntent(params.get("for"));

  // Where they were on the homepage when they chose, so Back puts them there again
  // (the browser's own guess on a same-page Back landed ~330px down from the top).
  const leftAt = useRef<number | null>(null);
  const choose = (i: Intent) => {
    track("home_intent_chosen", { intent: i });
    // Just curious: straight to the house page, the one place to look a home up.
    if (i === "look") return navigate("/house");
    leftAt.current = window.scrollY;
    setParams({ for: i });
    window.scrollTo({ top: 0 });
  };
  // Back to the homepage from a step: exactly where they left it, or the top.
  const was = useRef(intent);
  useLayoutEffect(() => {
    if (was.current && !intent) {
      const y = leftAt.current ?? 0;
      window.scrollTo({ top: y });
      // The browser restores its own guess just after a Back; set ours once more after it.
      requestAnimationFrame(() => window.scrollTo({ top: y }));
    }
    was.current = intent;
  }, [intent]);
  // The step's own back button: the same as the browser's Back when they came from here,
  // so Back after it doesn't bounce them into the step again.
  const back = () => (leftAt.current !== null ? navigate(-1) : setParams({}));

  // No intent: the homepage itself, with its own header and footer.
  if (!intent) return <Landing onHire={() => choose("project")} />;

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <SiteHeader floating={false} />
      <main className="flex-1">
        {intent === "project" ? (
          <ProjectAsk answer={INTENT_COPY.project.answer} onBack={back} onGo={navigate} known={knownHome(params)} />
        ) : intent === "look" ? (
          // One place to look up a home: the house page (old links to ?for=look land there too).
          <Navigate to="/house" replace />
        ) : (
          <AddressStep intent={intent} onBack={back} onGo={navigate} />
        )}
      </main>
    </div>
  );
};

export default Index;

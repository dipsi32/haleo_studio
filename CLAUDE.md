# Haleo: how we build

Haleo helps homeowners hire the right contractor and pay a fair price, and helps contractors win the jobs they want. San Jose first. Founder: Deepa (product and UX research). We are applying to Y Combinator, so everything we ship should either earn traction or make traction measurable.

## Product principles (apply to every change)

1. **Meet them at the moment of pain, where they already are.** The homeowner is in a Nextdoor thread with 40 names, holding a quote they don't trust, or texting a contractor. The contractor just got an inquiry and is deciding whether to drive out. Every entry point starts from that moment, in their words, and asks for nothing they don't already have.
2. **Cognitively easy.** One decision per screen. Lead with the answer ("Start with Acme Builders"), then the reasons. Plain words, no jargon or codes ("C-36" becomes "Plumbing"). Defaults that are right for most people. Everything optional is labelled optional.
3. **Honest, every line.** Label where each fact comes from: Public record, Their words, Their numbers, Our inference. Never state a code rule, a price estimate or a license status we didn't read. "Not checked" is never shown as "fine". Haleo doesn't vet, endorse or rate people. Trust is the product, and one overclaim costs more than any feature earns.
4. **Delight comes from feeling smart and looked after,** not from decoration. The "how did you know that?" moment: a fact they didn't expect, a question they'll be glad they asked, a message already written for them. Calm, warm, confident voice. We've got their back.
   **Voice, everywhere, no exceptions: a friend who cares, telling you something that matters.** Before shipping any line, read it out loud as that friend. Would they say it? Say the specific fact ("14 permits, back to 1960"), what it means for you, and what to do next. No AI slop, no clichés, no hype words ("seamless", "unlock", "game-changer", "peace of mind"), no ad voice, no urgency we made up. When something was hard to find, show the work ("We dug through all 14 permits on your home") rather than claim it was hard.
5. **Distribution is built into the product, not bolted on.** Every useful thing a user makes should naturally reach the other side or a neighbor:
   - Homeowner → contractor: bid requests and briefs carry Haleo to contractors who aren't on it yet. Make the contractor's first view valuable enough to claim their profile.
   - Contractor → homeowner: brief links (`/pro/links`) and visit prep. The homeowner should feel looked after, and they leave with something worth keeping.
   - Homeowner → homeowner: the thread they came from. Give them something worth posting back.
   Each loop needs an event that measures it (see `src/lib/analytics.ts`).
6. **One product, whichever door they came through.** Shortlist (`/shortlist`), brief (`/brief`), contractor invite (`/i/:token`), quote check (`/roast`, `/proposal`) and the contractor side (`/pro`) share one visual language, one voice and one set of components. A user who moves between flows should never feel they changed apps. Read `docs/design-values.md` first: content-first and warm (paper canvas, white cards, charcoal type, a serif for headlines and Figtree for the rest, hairlines, amber used rarely). When adding a screen, reuse the existing patterns (eyebrow, display headline with a quieter grey turn, hairline cards, source badges, sticky bottom action) before inventing new ones. Known drift to fix: `/roast`'s tier-coloured result card, the homepage hero story's own stylesheet, and the homepage and `SiteHeader` have separate navs.
7. **Measure what matters for YC.** Prefer metrics that show pull: shortlists completed, bid requests sent, contractors who open what homeowners send, profiles claimed from those, briefs sent through contractor links, repeat use. Name events in `analytics.ts` and say in the PR which metric a change should move.
8. **Build for pull, not praise.** Read `docs/pmf-pull.md` (PULL: Project, Unavoidable, List, Limitations). Pull belongs to a specific person. A contractor routing a real lead through their link is pull; compliments are not. Never pitch "pilots" or "design partners".
9. **Confidence before commitment.** Read `docs/positioning.md` before writing copy. Contractor headline: "Know the job before you make the trip." Haleo gathers the context; the contractor makes the call. Claim the problem (with sources), never an impact the pilot hasn't shown yet. Every new contractor or homeowner step should move one of the seven launch-scorecard questions (`/admin/pilot`).

## Engineering notes

- React + Vite + TypeScript + shadcn/Tailwind. Supabase (Postgres with row-level security, auth, edge functions in `supabase/functions`). Hosting on Cloudflare Pages. AI is Claude, through `supabase/functions/_shared/ai.ts`.
- Before pushing: `npx tsc --noEmit -p tsconfig.app.json`, `npx eslint <changed files>`, `npx vitest run`, `npm run build`. Building regenerates `supabase/functions/mcp/index.ts`, so revert it with `git checkout -- supabase/functions/mcp/index.ts`.
- Pure logic goes in `src/lib/*.ts` with a `*.test.ts` next to it. Pages stay thin.
- Three environments (`docs/environments.md`). Merging to `main` publishes **dev** (dev.haleo.studio) and redeploys dev's backend when `supabase/` changed. **Actions → Promote → demo**, then **→ production**, moves a build forward with its backend (migrations, functions, sign-in settings) first. Production gets only the build already on demo.
- No Lovable. This is a Claude Code project.
- Docs for each feature live in `docs/` (for example `docs/shortlist.md`, `docs/contractor-visit-prep.md`, `docs/new-backend.md`).

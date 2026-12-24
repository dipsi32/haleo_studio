# The brand, on every screen

- **The mark is "haleo."**: lower-case, Fraunces 600, letter-spacing -0.02em, ink `#26211a`, the full stop in amber `#b45309` (on a dark card: cream `#fbf8f2` with `#f59e0b`). It's drawn only by `src/components/Wordmark.tsx` (styles: `.haleo-wordmark` in `src/index.css`); `Logo` is a thin wrapper. Emails draw the same mark inline (`_shared/blockDigest.ts`, `_shared/permitWatch.ts`).
- **In a sentence the name is "Haleo".** Never "Haleo Studio", never "HALEO". The domain is haleo.studio.
- **Two fonts.** Fraunces for headlines and the mark, Figtree for everything you read or tap, IBM Plex Mono only for small labels. Nothing else is loaded.
- `src/lib/brand.test.ts` fails the build if a hand-drawn mark, the old "h" circle, a stray font or a wrong spelling comes back.

# Architectural & Balancing Decisions

1. **Deterministic Step-able Race Engine**: `RaceSession` wraps `RaceState` and exposes `advanceLap()` so the live race viewer, lap scrubber, and interactive pit-wall commands (box now, tyre compound, push/conserve pace) operate lap-by-lap using a seeded `mulberry32` stream.
2. **Staff Modifier Soft-Cap**: Combined staff multipliers pass through `combineStaffBonuses()` with a soft-cap (`STAFF_MODIFIER_SOFT_CAP = 1.25`), configurable in `src/engine/balance.ts`.
3. **Static SPA Hosting & PWA**: Built with Vite into `dist/` with `public/_redirects` for Cloudflare Pages / Netlify and `vercel.json` for Vercel, plus an offline service worker and Web App Manifest.
4. **Repository Abstraction**: `GameRepository` (`src/repository/gameRepository.ts`) provides `LocalRepository` (IndexedDB + localStorage fallback) and a clean `RemoteRepository` stub for future online leagues and leaderboards.

# F1 Racing Manager (Web Edition)

A browser-based F1 team management game ported and expanded from a Telegram bot, built with Vite, React, TypeScript, Tailwind CSS, Zustand, and `idb-keyval`.

## Local Development & Tests
```bash
npm install
npm test
npm run sim:season
npm run build
```

## Deploy Static Site (`dist/`)
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Fallback:** Included via `public/_redirects` (Cloudflare Pages & Netlify) and `vercel.json` (Vercel).

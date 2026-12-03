---
inclusion: always
---

# Tech Stack

- **Framework:** Next.js 15.5.29 (App Router) with React 19.1.10. Keep these patched versions; earlier ones are affected by CVE-2025-66478.
- **Language:** TypeScript, strict. Import project modules through the `@/` alias.
- **Styling:** one plain CSS file, `app/globals.css`. No CSS framework, CSS modules or CSS-in-JS. Sizes use container query units (`cqh`, `cqw`, `cqmin`) and `clamp()`.
- **Fonts:** `next/font/google` in `app/layout.tsx`: Fraunces (`--font-display`, UI text) and Fleur De Leah (`--font-gothic`, title and subtitle only).
- **Runtime deps:** only `next`, `react`, `react-dom`. Do not add dependencies without a clear need.
- **Node:** 20.9 or newer.

## Structure

- `app/page.tsx`: single client component (`"use client"`) holding screen state, timing, audio and all screen components.
- `lib/game.ts`: pure, immutable game rules. No React, DOM or browser APIs here.
- `lib/assets.ts`: species list, sprite paths, event mapping, gallery data and credits.
- `public/`: artwork, sprites (`assets/fungi/<species>/<stage>.png`), event images, real-fungi photos, music.

## Data and state

- No backend, no API routes, no environment secrets. The only persisted value is the best time in `localStorage` (`attack-on-fungi-nightfall:best-ms`).
- Mushroom positions are 0–1 fractions of the field. Pixel sizes are used only for spacing, and `measureField` in `page.tsx` must match the CSS `--m` mushroom size.

## Workflow

- Verify with `npm run build`. There is no test suite. For visual changes, check desktop (1440×900) and portrait (600×1000) screenshots.
- Deploy manually with the Vercel CLI: `npx vercel --prod`.
- Keep changes minimal and scoped to the request. Update `README.md` when behavior or structure it describes changes.
- Credit every third-party asset (photographer, source, license, modifications) in `lib/assets.ts` and `README.md`.

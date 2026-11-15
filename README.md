# Attack on Fungi: Nightfall

*Conquer the garden before dawn.*

A single-player Halloween browser game. Grow mushrooms, spread spores, and fill a 4×4 night garden as fast as you can.

**Play:** https://attack-on-fungi-kiroween.vercel.app

## Gameplay

- The garden starts with a single spore. Click a mushroom to grow it one stage: spore → bud → young → mature.
- When a mushroom matures, it spreads spores to its empty neighbours (up, down, left, right).
- Three matching mature mushrooms in a horizontal or vertical row summon a Halloween visitor:

  | Mushroom         | Event        |
  | ---------------- | ------------ |
  | Spotted Cap      | Evil Pumpkin |
  | Sleepy Tall      | Little Ghost |
  | Shelf Fungus     | Bat          |
  | Cheerful Cluster | Spider       |
  | Puffball         | Gravestone   |

- The game ends when all 16 tiles are mature. Your best time is saved in the browser (`localStorage`).

## Setup

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
npm start        # serve the production build
```

## Project structure

```
app/page.tsx      Screen flow and UI
app/globals.css   Styling
lib/game.ts       Pure game logic (board, growth, spreading, combos, victory)
lib/assets.ts     Mushroom and event asset paths
public/assets/    Mushroom and event artwork
public/audio/     Background music
scripts/normalize-sprites.mjs  One-off script that re-centres the mushroom PNGs from the asset pack
```

## Deployment

Deployed on Vercel as a static Next.js app (no backend). To deploy your own copy:

```bash
npx vercel --prod
```

## Credits

- Music: "The Field Of Dreams" by Paulius Jurgelevičius, released into the public domain.
- Code: MIT License (see `LICENSE`).

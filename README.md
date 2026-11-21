# Attack on Fungi: Nightfall

*Conquer the garden before dawn.*

A single-player Halloween browser game. Grow mushrooms across a night garden, collect them in matching pairs, and summon the Halloween visitors you need as fast as you can.

**Play:** https://attack-on-fungi-kiroween.vercel.app

## Gameplay

- The garden starts with 5 spores at random spots on the open ground. Click a mushroom to grow it one stage: spore → bud → young → mature.
- Click a mature mushroom to collect it into the 3-slot stack at the bottom. Collecting it spreads 1–4 spores to free nearby spots in any of 8 directions. At most 24 mushrooms can be on the field.
- If the collected mushroom matches the previous one, the pair clears and summons a Halloween visitor:

  | Mushroom         | Event        |
  | ---------------- | ------------ |
  | Spotted Cap      | Evil Pumpkin |
  | Sleepy Tall      | Little Ghost |
  | Shelf Fungus     | Bat          |
  | Cheerful Cluster | Spider       |
  | Puffball         | Gravestone   |

- Each run picks 3 visitors as goals (2 of each), shown at the top. Summon them all to win. Your best time is saved in the browser (`localStorage`).
- If all 3 stack slots fill up, the run is lost.
- If the field empties before the goals are done, 5 new spores appear.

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
lib/game.ts       Pure game logic (placement, growth, spreading, stack, goals)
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

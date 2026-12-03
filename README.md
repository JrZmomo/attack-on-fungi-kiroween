# Attack on Fungi: Nightfall

*Conquer the garden before dawn.*

A single-player Halloween browser game. Grow mushrooms across a night garden, collect them in matching pairs, and summon the Halloween visitors you need as fast as you can.

**Play:** https://attack-on-fungi-kiroween.vercel.app

## Gameplay

- When you press BEGIN or Play Again, 5 spores appear at random spots on the open ground. Click a mushroom to grow it one stage: spore → bud → young → mature.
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
.kiro/specs/      Kiro spec: requirements, design and task history
.kiro/steering/   Kiro steering: tech stack, gameplay conventions, visual design
```

## Deployment

Deployed on Vercel as a static Next.js app (no backend). To deploy your own copy:

```bash
npx vercel --prod
```

## Credits

- Game artwork: the 20 mushroom growth-stage sprites, the Halloween event illustrations, the game backgrounds, the start-screen parallax layers, the bat and the instruction frame were created with ChatGPT's AI image generation tools under the author's creative direction for Nightfall.
  - The mushroom and event sprites are pre-existing artwork. They were assembled for this project into an asset pack (`attack-on-fungi-nightfall-25-assets.zip`), which is not a third-party or commercial pack, and re-centred with `scripts/normalize-sprites.mjs` (no pixels redrawn).
  - The artwork is not covered by the MIT License. No separate license is stated for it here.
- Music: "The Field Of Dreams" by pauliuw (Paulius Jurgelevičius), from [OpenGameArt](https://opengameart.org/content/the-field-of-dreams), released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Real mushroom photos in the results screen's "Meet the Fungi" gallery (`public/images/real-fungi/`), from Wikimedia Commons, cropped and resized to 512×512 WebP:
  - Fly Agaric: Bernard Spragg, [source](https://commons.wikimedia.org/wiki/File:Fly_Agaric.(Amanita_muscaria)_(48201673922).jpg), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
  - Amethyst Deceiver: Lucian Clanet, [source](https://commons.wikimedia.org/wiki/File:Laccaria_amethystina_01.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  - Chicken of the Woods: Peter Stevens, [source](https://commons.wikimedia.org/wiki/File:Laetiporus_sulphureus_(7978650977).jpg), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/)
  - Parrot Waxcap: Daniel Seth Jackson, [source](https://commons.wikimedia.org/wiki/File:Gliophorus_psittacinus_164215993.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  - Common Puffball: Holger Krisp, [source](https://commons.wikimedia.org/wiki/File:Lycoperdon-perlatum.jpg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Fonts: [Fraunces](https://fonts.google.com/specimen/Fraunces) by Undercase Type, Phaedra Charles and Flavia Zimbardi, and [Fleur De Leah](https://fonts.google.com/specimen/Fleur+De+Leah) by Robert Leuschke, both under the [SIL Open Font License 1.1](https://openfontlicense.org/). They are loaded at build time with `next/font/google` and are not stored in this repository.
- Code: MIT License (see `LICENSE`). It covers the source code only, not the artwork, photos, music or fonts listed above.

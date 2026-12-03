# Design Document

## Overview

The game is a static Next.js App Router site with no backend. All gameplay runs in the browser. Game rules live in a pure TypeScript module (`lib/game.ts`), asset paths and content data live in `lib/assets.ts`, and a single client component (`app/page.tsx`) owns screen flow, timing, audio and rendering. Styling is plain CSS in `app/globals.css`. The site is deployed to Vercel.

## Architecture

```mermaid
flowchart LR
  Page["app/page.tsx<br/>Home (client component)"] -->|"createGame / clickMushroom / reseed"| Game["lib/game.ts<br/>pure rules"]
  Page -->|"SPECIES, EVENTS, REAL_FUNGI, mushroomSrc, MUSIC_SRC"| Assets["lib/assets.ts<br/>data + paths"]
  Game --> Assets
  Page --> CSS["app/globals.css"]
  Page --> Public["public/<br/>images, sprites, audio"]
  Page -->|best time| LS[("localStorage")]
```

| File | Responsibility |
| --- | --- |
| `app/layout.tsx` | Loads Fraunces (UI) and Fleur De Leah (title) with `next/font/google`, sets metadata and viewport. |
| `app/page.tsx` | `Home` state machine and all screen components: `StartScreen`, `Instructions`, `GameScreen`, `Results`, `FungiGuide`, `MuteButton`, icons. |
| `lib/game.ts` | Immutable game state and rules: sowing, growth, collecting, pair clearing, spreading, goals, win/loss. |
| `lib/assets.ts` | Species list, stage sprite paths, species → event mapping, real-fungi gallery data and credits, music path, image preload list. |
| `app/globals.css` | Design tokens, screen layouts, animations, responsive and reduced-motion rules. |
| `scripts/normalize-sprites.mjs` | One-off script that re-centred the mushroom PNGs from the asset pack. |

## Screen flow

```mermaid
stateDiagram-v2
  [*] --> start
  start --> instructions: START (empty field)
  instructions --> game: BEGIN (new game, timer starts)
  game --> results: win or loss, after 1 s
  results --> game: Play Again (new game, timer starts)
  results --> start: Main Menu
```

`Home` holds `screen: "start" | "instructions" | "game" | "results"`. The Instructions overlay is rendered as a child of `GameScreen` over an empty field (`emptyGame()`: no spores, no goals). BEGIN and Play Again both call `startRun`, which creates the game with `createGame()`, clears events, starts the timer and switches to the game screen. A ref guard makes repeated BEGIN presses start only one run.

## Game state (`lib/game.ts`)

```ts
interface Mushroom { id; species; stage: 0|1|2|3; x; y }   // x, y: foot point as 0-1 fractions of the field
interface GameState {
  mushrooms: Mushroom[];
  stack: Species[];            // oldest first, max 3
  goals: { species; need }[];  // 3 random species, need 2 each
  summons: { id; species }[];  // every visitor summoned this run
  collected: number;
  nextId: number;
  status: "playing" | "won" | "lost";
}
interface Field { w; h; size }  // measured field box and mushroom size in px
```

Constants: `MAX_MUSHROOMS = 24`, `STACK_SIZE = 3`, `RESPAWN_COUNT = 5`, 3 goal kinds, 2 summons each.

All functions return new state objects. `clickMushroom` returns the same object when nothing changes, so the page can skip updates.

- `createGame()`: empty field, random goals.
- `emptyGame()`: no mushrooms and no goals. Shown behind the Instructions overlay before a run starts.
- `reseed(state, field)`: sows 5 spores when the field is empty and the run is playing. The page calls it from an effect on the game screen, which covers both the opening spores after BEGIN or Play Again and later refills.
- `clickMushroom(state, id, field)`: grows a mushroom one stage, or calls `collect` at stage 3.
- `collect`: appends to the stack, clears a matching newest pair into a summon, then sets `lost` if the stack has 3 items, else `won` if all goals are met. Only while still playing does it call `spread`.
- `spread`: tries the 8 directions in random order at 1–1.35 × the mushroom size from the parent, placing 1–4 spores on free spots.
- `isFree`: keeps the sprite inside the field and at least 0.85 × size from other mushrooms. Positions are fractions, so the layout survives resizes. Pixel sizes are used only for spacing.

The page measures the field with `measureField`, which mirrors the CSS `--m: min(15.5cqh, 26cqw)` mushroom size.

## Page-level concerns (`app/page.tsx`)

- **Timing:** `startRef` is set on BEGIN or Play Again. The final time is taken in the click handler when the status leaves `playing`. Best time is stored in `localStorage` under `attack-on-fungi-nightfall:best-ms`, only for wins.
- **Events:** each new summon gets a spot from `pickSpot` (random, below the 90px HUD band, away from earlier events). `motionVars` turns the spot into CSS variables for duration and negative delay, so the CSS bounce animations start at the spawn point. Bounds live in CSS container units so events stay on screen after a resize.
- **Audio:** one `HTMLAudioElement` is created on mount (loop, volume 0.25). If `play()` is rejected, it retries on the first `pointerdown` or `keydown`. Screen changes never pause or rewind it. Mute sets `audio.muted`. The mute button appears on the Start and game screens.
- **Preloading:** all mushroom stage sprites and event images are preloaded on mount.
- **Start Screen parallax:** a `pointermove` listener writes `--mx` and `--my` (−1 to 1) via `requestAnimationFrame`. Each layer's CSS `--depth` (6, 12, 22px) sets its shift. The listener is only attached for hover-capable fine pointers without reduced motion.
- **Gallery:** `FungiGuide` is a modal dialog. Escape closes the credits popover first, then the dialog. Clicking the backdrop closes it, and focus returns to the entry button.

## Content data (`lib/assets.ts`)

- Species to visitor: Spotted Cap → Evil Pumpkin, Sleepy Tall → Little Ghost, Shelf Fungus → Bat, Cheerful Cluster → Spider, Puffball → Gravestone.
- `REAL_FUNGI` pairs each species with a real mushroom (Fly Agaric, Amethyst Deceiver, Chicken of the Woods, Parrot Waxcap, Common Puffball): common and scientific name, one fact, a local 512×512 WebP photo, photographer, source URL and license.

## Error handling

- Field measurement returns `null` before layout; callers skip the action.
- Sowing and spreading give up after a fixed number of attempts when no free spot exists.
- Audio failures are swallowed; the game runs silently.
- An invalid or missing stored best time is ignored.

## Verification approach

The project has no automated test suite. Each change was checked with a production build (`npm run build`) and, for visual changes, headless Microsoft Edge screenshots at desktop (1440×900) and portrait (600×1000) sizes. Behavior that only shows up during a full run (summons, results, gallery) has no automated checks and relies on playing the game.

## Development workflow

The game was built in Kiro IDE through agent chat sessions: one requested change at a time, implemented by the agent, verified as above, then committed, pushed and deployed with the Vercel CLI after approval. A user-level global steering file set working rules (ask before commits and deploys, minimal changes, verify with the build). This spec and the workspace steering files in `.kiro/steering/` were added at submission time to document the finished implementation.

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

### Screen flow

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

## Components and Interfaces

| File | Responsibility |
| --- | --- |
| `app/layout.tsx` | Loads Fraunces (UI) and Fleur De Leah (title) with `next/font/google`, sets metadata and viewport. |
| `app/page.tsx` | `Home` state machine and all screen components: `StartScreen`, `Instructions`, `GameScreen`, `Results`, `FungiGuide`, `MuteButton`, icons. |
| `lib/game.ts` | Immutable game state and rules: sowing, growth, collecting, pair clearing, spreading, goals, win/loss. |
| `lib/assets.ts` | Species list, stage sprite paths, species → event mapping, real-fungi gallery data and credits, music path, image preload list. |
| `app/globals.css` | Design tokens, screen layouts, animations, responsive and reduced-motion rules. |
| `scripts/normalize-sprites.mjs` | One-off script that re-centred the mushroom PNGs from the asset pack. |

### Game rules (`lib/game.ts`)

All functions return new state objects. `clickMushroom` returns the same object when nothing changes, so the page can skip updates.

- `createGame()`: empty field, random goals.
- `emptyGame()`: no mushrooms and no goals. Shown behind the Instructions overlay before a run starts.
- `reseed(state, field)`: sows 5 spores when the field is empty and the run is playing. The page calls it from an effect on the game screen, which covers both the opening spores after BEGIN or Play Again and later refills. When random spots box out the rest of a batch, it tries again up to 20 times and keeps the fullest batch.
- `clickMushroom(state, id, field)`: grows a mushroom one stage, or calls `collect` at stage 3.
- `collect`: appends to the stack, clears a matching newest pair into a summon, then sets `lost` if the stack has 3 items, else `won` if all goals are met. Only while still playing does it call `spread`.
- `spread`: tries the 8 directions in random order at 1–1.35 × the mushroom size from the parent, placing 1–4 spores on free spots.
- `relayout(state, field)`: after the field is resized, moves each mushroom that is outside the field or too close to an earlier one to the nearest free spot, searched in widening rings of 16 directions. A mushroom stays put when no spot is free. The page calls it from a `ResizeObserver` on the field during play.
- `isFree`: keeps the sprite inside the field and at least 0.85 × size from other mushrooms. Positions are fractions, so they scale with the field, and `relayout` restores the spacing a resize breaks. Pixel sizes are used only for spacing.

The page measures the field with `measureField`, which mirrors the CSS `--m: min(15.5cqh, 26cqw)` mushroom size. The field sits between the goals and the stack; on screens too short for both insets, its top moves up so the field stays one mushroom tall.

### Page-level concerns (`app/page.tsx`)

- **Timing:** `startRef` is set on BEGIN or Play Again. The final time is taken in the click handler when the status leaves `playing`. Best time is stored in `localStorage` under `attack-on-fungi-nightfall:best-ms`, only for wins. On a win the page reads the stored time again first, so a faster time saved by another tab is kept.
- **Events:** each new summon gets a spot from `pickSpot` (random, below the 90px HUD band, away from where the other visitors are at that moment, read from the DOM because they roam). `eventBounds` measures the game screen, the box the CSS container units use, so the sprite size matches `--ev`. `motionVars` turns the spot into CSS variables for duration and negative delay, so the CSS bounce animations start at the spawn point. Bounds live in CSS container units so events stay on screen after a resize.
- **Audio:** one `HTMLAudioElement` is created on mount (loop, volume 0.25). If `play()` is rejected, it retries on the first `pointerdown` or `keydown`. Screen changes never pause or rewind it. Mute sets `audio.muted`. The mute button appears on the Start and game screens, above the Instructions overlay.
- **Preloading:** all mushroom stage sprites and event images are preloaded on mount.
- **Start Screen parallax:** a `pointermove` listener writes `--mx` and `--my` (−1 to 1) via `requestAnimationFrame`. Each layer's CSS `--depth` (6, 12, 22px) sets its shift. The listener is only attached for hover-capable fine pointers, and it ignores moves while reduced motion is requested, so turning the setting on stops the parallax at once.
- **Gallery:** `FungiGuide` is a modal dialog. Escape closes the credits popover first, then the dialog. Clicking the backdrop closes it, and focus returns to the entry button. While it is open the results behind it are `inert`, so Tab cannot reach the buttons behind it.

## Data Models

### Game state (`lib/game.ts`)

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

### Content data (`lib/assets.ts`)

- Species to visitor: Embercap → Evil Pumpkin, Moonveil → Little Ghost, Duskwing → Bat, Hexlings → Spider, Hollowpuff → Gravestone.
- `REAL_FUNGI` pairs each species with a real mushroom (Fly Agaric, Amethyst Deceiver, Chicken of the Woods, Parrot Waxcap, Common Puffball): common and scientific name, one fact, a local 512×512 WebP photo, photographer, source URL and license.

### Persisted data

- Best time in milliseconds, in `localStorage` under `attack-on-fungi-nightfall:best-ms`. Nothing else is stored, and there is no server-side data.

## Correctness Properties

These properties restate rules that `lib/game.ts` already implements, as described above and in the requirements. None of them is checked by an automated test today.

### Property 1: Field limits and spacing

*For any* game state produced by sowing or spreading, the field holds at most 24 mushrooms, and every mushroom lies inside the field and at least 0.85 × the mushroom size from every other mushroom.

**Validates: Requirements 2.3, 2.4, 3.2**

### Property 2: Growth advances one stage

*For any* playing state and any mushroom below stage 3, clicking it raises that mushroom's stage by exactly one and leaves the stack, goals, summons and other mushrooms unchanged.

**Validates: Requirements 2.2, 3.4**

### Property 3: Collecting and pair clearing

*For any* playing state and any stage-3 mushroom, clicking it removes that mushroom and adds 1 to `collected`. If its species matches the newest stack item, both are removed from the stack and one summon of that species is added; otherwise the species is appended to the stack.

**Validates: Requirements 3.1, 4.1**

### Property 4: Win and loss

*For any* collection, the run is lost when the stack holds 3 items after pair clearing, otherwise won when every goal's summon count reaches its need, otherwise still playing. A collection that ends the run adds no spores.

**Validates: Requirements 3.3, 4.3, 5.3**

### Property 5: Finished runs ignore clicks

*For any* state whose status is `won` or `lost`, and for any click on an unknown mushroom id, `clickMushroom` returns the same state object.

**Validates: Requirements 4.4**

### Property 6: Goals

*For any* game created by `createGame()`, there are exactly 3 goals with different species, each needing 2 summons.

**Validates: Requirements 5.1**

## Error Handling

- Field measurement returns `null` before layout; callers skip the action.
- Sowing and spreading give up after a fixed number of attempts when no free spot exists.
- Audio failures are swallowed; the game runs silently.
- An invalid or missing stored best time is ignored. When the browser blocks storage, reads and writes fail quietly and the best time lasts only for the page load.

## Testing Strategy

The project has no automated test suite, so the correctness properties above are not covered by automated tests. Each change was checked with a production build (`npm run build`) and, for visual changes, headless Microsoft Edge screenshots at desktop (1440×900) and portrait (600×1000) sizes. Behavior that only shows up during a full run (summons, results, gallery) has no automated checks and relies on playing the game.

## Development Workflow

The game was built in Kiro IDE through agent chat sessions: one requested change at a time, implemented by the agent, verified as above, then committed, pushed and deployed with the Vercel CLI after approval. A user-level global steering file set working rules (ask before commits and deploys, minimal changes, verify with the build). This spec and the workspace steering files in `.kiro/steering/` were added at submission time to document the finished implementation.
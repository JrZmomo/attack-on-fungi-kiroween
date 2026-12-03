# Design Document

## Overview

This design covers two small, independent changes to the Instructions overlay of *Attack on Fungi: Nightfall*, plus the documentation updates that keep the project in sync with the new flow.

1. **Left-aligned instruction text.** The four rule sentences read as a single left-aligned block whose left edge is shared across both paragraph groups. Every line starts at the Notice_Body's left content edge, and the Notice_Body keeps its existing insets inside the smoke border, unchanged, which provide consistent horizontal padding; the right edge of wrapped lines is ragged, and the text block is not centered to a pixel tolerance. The smoke-frame panel, the vertical centering of the content, and the BEGIN button stay centered. Every other visual property (wording, fonts, colors, spacing, animation) is unchanged.
2. **START opens the Instructions overlay only.** Today START runs `openInstructions()`, which already calls `createGame()` (picking the 3 Goals) and lets the sowing effect run while the screen is `"instructions"`, so the Goals bar and the 5 opening spores appear behind the overlay. After this change, START shows an empty Game screen behind the overlay; all new-run initialization (Goals, opening spores, empty Stack, zero Visitors, zeroed counts, Run timer start) happens when the player presses BEGIN. Play Again keeps initializing a run immediately without the overlay.

The whole feature lives in three files: `app/page.tsx` (state flow and one small JSX wrapper), `app/globals.css` (alignment), and `lib/game.ts` (one new empty-state constructor). Documentation lands in `README.md` and `.kiro/steering/gameplay.md`. `lib/game.ts` game rules are otherwise untouched, and all music behavior is preserved.

### Grounding in the current code

- `app/page.tsx` holds screen state (`"start" | "instructions" | "game" | "results"`), the `game` state, `startRef` (the Run timer), the shared audio element, and the sowing effect.
- The sowing effect currently runs for both `"instructions"` and `"game"`:
  ```ts
  if (screen !== "game" && screen !== "instructions") return;
  if (game.status !== "playing" || game.mushrooms.length > 0) return;
  const field = measureField(fieldRef.current);
  if (field) setGame((g) => reseed(g, field));
  ```
  This is the exact line that lets spores appear behind the overlay.
- `openInstructions()` calls `setGame(createGame())`, `setEventSpots({})`, `setScreen("instructions")`.
- `beginPlay()` sets `startRef.current = performance.now()`, `setScreen("game")`, `startMusic()`.
- `playAgain()` calls `setGame(createGame())`, `setEventSpots({})`, `setNewBest(false)`, `beginPlay()`.
- The Instructions overlay markup (`Instructions` component) is a `.notice-body` flex column holding two `.notice-group` divs and the BEGIN `.line-btn`; `.notice-body` has `text-align: center`.

## Architecture

The feature changes the ordering of state initialization in the screen flow and adjusts one CSS rule and one JSX wrapper. No new modules, routes, dependencies, or data stores are introduced (consistent with `.kiro/steering/tech.md`: runtime deps stay `next`, `react`, `react-dom`).

```mermaid
stateDiagram-v2
    [*] --> Start
    Start --> Instructions: START (openInstructions)\nempty game shown behind overlay\nno goals, no spores, timer not started
    Instructions --> Game: BEGIN (beginPlay, once)\ninit run: goals + spores + timer
    Game --> Results: ending click (+1s hold)
    Results --> Game: Play Again (startRun, no overlay)
    Results --> Start: Main Menu
```

Key ordering principle: **initialization moves from the START edge to the BEGIN edge.** START transitions `start → instructions` with an *empty* game state; BEGIN transitions `instructions → game` and performs the single initialization that used to happen on START.

## Components and Interfaces

### 1. `lib/game.ts` — new empty-state constructor

Add a pure constructor for the "nothing has started yet" state shown behind the overlay. It mirrors `createGame()` but picks **no** Goals, so the Goals bar renders zero Goal items (Requirement 2.2, 2.4, 2.6).

```ts
/** State shown before a run starts: nothing sown, no goals picked. */
export function emptyGame(): GameState {
  return { mushrooms: [], stack: [], goals: [], summons: [], collected: 0, nextId: 1, status: "playing" };
}
```

Rationale: `createGame()` always picks 3 Goals, so it cannot represent "no Goals picked". Adding a sibling constructor keeps the rule/constant ownership in `lib/game.ts` (per `.kiro/steering/gameplay.md`) and keeps `page.tsx` free of inline state literals. `createGame()` itself is unchanged and is still the sole source of the 3-random-Goals rule used at BEGIN.

### 2. `app/page.tsx` — state flow

Introduce a `begunRef` guard and factor the run initialization into one `startRun()` helper shared by BEGIN and Play Again.

| Function | Before | After |
| --- | --- | --- |
| initial `useState` | `createGame()` | `emptyGame()` (no unused Goal pick before any run) |
| `openInstructions` | `setGame(createGame())`, reset spots, `setScreen("instructions")` | `begunRef.current = false`, `setGame(emptyGame())`, reset spots, `setScreen("instructions")` |
| `startRun` (new) | — | `setGame(createGame())`, `setEventSpots({})`, `startRef.current = performance.now()`, `setScreen("game")`, `startMusic()` |
| `beginPlay` | set timer, `setScreen("game")`, `startMusic()` | `if (begunRef.current) return; begunRef.current = true; startRun();` |
| `playAgain` | `setGame(createGame())`, reset spots, `setNewBest(false)`, `beginPlay()` | `setNewBest(false); startRun();` |

Illustrative shape:

```ts
const begunRef = useRef(false);

const startRun = () => {
  setGame(createGame());          // picks the 3 Goals (Req 3.2)
  setEventSpots({});
  startRef.current = performance.now(); // timer starts at BEGIN / Play Again (Req 3.5)
  setScreen("game");              // sowing effect then sows the opening spores (Req 3.3)
  startMusic();                   // resume if paused; never rewind (Req 5.2)
};

const openInstructions = () => {
  begunRef.current = false;       // arm the once-per-overlay guard (Req 3.9)
  setGame(emptyGame());           // empty field, empty stack, zero goals (Req 2.2, 2.4, 2.6)
  setEventSpots({});
  setScreen("instructions");
};

const beginPlay = () => {
  if (begunRef.current) return;   // a second activation of the same overlay is a no-op (Req 3.9)
  begunRef.current = true;
  startRun();
};

const playAgain = () => {
  setNewBest(false);
  startRun();                     // direct, no overlay (Req 4.3)
};
```

`playAgain` deliberately bypasses the `begunRef` guard by calling `startRun()` directly, so Play Again is never blocked by the overlay guard.

### 3. `app/page.tsx` — sowing effect scope

Restrict the sowing effect to the Game screen so nothing is sown while the overlay is shown (Requirement 2.3), while preserving the mid-run empty-field reseed (Requirement 4.2) and producing the opening spores the moment the screen becomes `"game"` (Requirement 3.3):

```ts
// change only the guard line
if (screen !== "game") return;
```

Because the effect depends on `[screen, game]`, the first render after `setScreen("game")` (with `createGame()`'s empty `mushrooms`) triggers the single opening sow. During `"instructions"` the effect returns early, so a window resize while the overlay is open sows nothing (Requirement 2.3).

### 4. `app/page.tsx` — Instructions markup (one wrapper)

Wrap the two `.notice-group` divs in a single `.notice-text` container so the text has one shared box to left-align within, while the BEGIN button remains a separate centered flex child:

```tsx
<div className="notice-body">
  <div className="notice-text">
    <div className="notice-group"> …two <p> … </div>
    <div className="notice-group"> …two <p> … </div>
  </div>
  <button className="line-btn" onClick={onDismiss} autoFocus>Begin</button>
</div>
```

This is the minimal structural change needed to satisfy "a single shared left edge across both paragraph groups" (Requirement 1.1) without disturbing the button (Requirement 1.4) or group spacing (Requirement 1.7).

### 5. `app/globals.css` — alignment

```css
.notice-body {
  /* was: text-align: center; */
  text-align: left;
}

/* New: one shared box for both paragraph groups.
   max-width keeps it inside the Notice_Body (and so inside the smoke border)
   and lets lines wrap. Because the text wraps, the box spans the full
   Notice_Body width, so every line starts at the Notice_Body's left content
   edge. Left-aligned text gives one shared edge; the right edge is ragged. */
.notice-text {
  max-width: 100%;
}
```

The horizontal padding comes from the existing `.notice-body` insets inside the smoke border (`inset: 19% 22% 16% 20%`), which this change leaves as they are; no padding is added to `.notice-text`. The block is not shrink-to-fit centered: with wrapped lines, the gap between the Notice_Body left edge and the text is 0 px, and the gap on the right varies with wrapping (measured at 1.75 px at 1440×900 and 61.45 px at 600×1000). Requirement 1.2 accepts this ragged right edge and needs no JavaScript text measurement.

Everything else in `.notice-body` (flex column, `align-items: center`, `justify-content: center`, `text-wrap: balance`), `.notice-group + .notice-group { margin-top }`, `.notice p`, and `.notice .line-btn` is left untouched, preserving vertical centering (Requirement 1.5), the existing Notice_Body insets inside the smoke border (Requirement 1.2), the centered button (Requirement 1.4), group spacing, fonts, colors, shadow, and animation (Requirement 1.7). The `.line-btn` stays centered because it remains a direct flex child governed by `align-items: center`, unaffected by `text-align`.

## Data Models

No data model changes. `GameState` (in `lib/game.ts`) is reused as-is; `emptyGame()` returns a `GameState` with `goals: []` and all collections empty. The only persisted value remains the best time in `localStorage` under `attack-on-fungi-nightfall:best-ms` (unchanged).

## Error Handling

- **Double BEGIN activation (Req 3.9):** the `begunRef` guard makes the second and later activations of the same overlay opening no-ops, so exactly one run is started, one Goal set picked, one batch of opening spores sown, and the timer kept at the first activation. The ref is re-armed (`false`) only in `openInstructions`.
- **Audio playback rejection at BEGIN (Req 5.7):** `startMusic()` already swallows a rejected `play()` via `.catch(() => {})`; the overlay still closes and the run still initializes because music is handled independently of state init.
- **Field not yet measurable:** the sowing effect no-ops when `measureField` returns `null` (field has zero size) and re-runs on the next `game`/`screen` change, so the opening spores still appear once the Game screen has laid out.
- **Clicks during instructions:** mushroom clicks are already ignored unless `screen === "game"` (handled in `handleMushroomClick`), so clicks "behind" the overlay change nothing (Requirement 2.7). The overlay sits above the field and intercepts outside clicks via its own backdrop.

## Testing Strategy

### Property-based testing: not applicable

`package.json` defines only `dev`, `build`, and `start` scripts with dependencies limited to `next`, `react`, and `react-dom` — **there is no test runner or PBT library in the project**, and `.kiro/steering/tech.md` states "There is no test suite" and asks for verification via `npm run build` plus desktop/portrait screenshots.

Beyond the missing harness, the change itself is not a good PBT target: it is CSS layout alignment plus React state-flow wiring (screen transitions, a boolean guard, an effect-scope guard, DOM focus, and audio side effects). These behaviors do not vary meaningfully across a large generated input space; there is no "for all inputs X, property P(X)" statement that adds value over a handful of concrete checks. The pure game logic in `lib/game.ts` that *would* suit PBT (`createGame`, `reseed`, `clickMushroom`) is unchanged by this spec and therefore out of scope. Accordingly, the Correctness Properties section is intentionally omitted.

### Verification plan (example / manual checks)

**Build and types**
- `npm run build` passes with no TypeScript or lint errors (adds `emptyGame`, `begunRef`, `startRun`).

**Left-aligned text (Req 1) — visual checks at 1440×900 and 600×1000**
- Every line of both paragraph groups shares one left edge (Req 1.1).
- Every line starts within 1 px of the notice body's left content edge, the notice body keeps its existing insets inside the smoke border, and a ragged right edge on wrapped lines is accepted (Req 1.2).
- Smoke frame and purple panel keep their pre-change position and size (Req 1.3).
- BEGIN button stays horizontally centered (Req 1.4); text + button block stays vertically centered (Req 1.5).
- No clipped text and no scrollbar; all content inside the smoke border (Req 1.6).
- Wording, grouping, fonts, colors, shadow, group spacing, button styling, overlay tint/blur, frame art, panel color, and open animation unchanged — confirm via diff that only `text-align` changed and `.notice-text` was added (Req 1.7).

**START opens overlay only (Req 2) — manual/DevTools checks**
- After START: overlay shown over the Game screen, keyboard focus on BEGIN (Enter/Space activates it) (Req 2.1).
- Field shows zero mushrooms from START press until BEGIN, including after a window resize while the overlay is open (Req 2.3).
- Stack slots empty, zero Visitors, zero Goal items — including when reached via Main Menu after a prior win or loss (Req 2.4).
- Goals bar renders `header.hud` with an empty `ul.goals` (only the hairline border + wash visible) (Req 2.6).
- The Run timer has not started (verify the recorded Completion time excludes overlay dwell time) (Req 2.5, 3.6).
- Clicking/tapping/keying anywhere outside BEGIN and Mute leaves field/stack/visitors/goals/timer unchanged and keeps the overlay open (Req 2.7).

**BEGIN starts the run (Req 3)**
- BEGIN picks 3 distinct Goals (2 each), sows exactly 5 opening spores, empties stack, zeroes counts, and starts the timer at the press — via pointer and via keyboard (Req 3.1–3.5, 3.7).
- Fast double-activation of BEGIN starts exactly one run / one Goal set / one spore batch, timer anchored to the first activation (Req 3.9).
- During play, mushroom clicks grow (stage 0–2) or collect (stage 3) as before (Req 3.8).

**Preserved gameplay and music (Req 4, 5)**
- Play Again starts a new run with no overlay, fresh Goals, 5 opening spores, timer from the Play Again press (Req 4.3); Main Menu returns to Start and keeps the best time (Req 4.4).
- Mid-run empty field reseeds 5 spores (Req 4.2); win/loss, results hold (1s), times in `M:SS.t`, and best-time persistence are unchanged (Req 4.5–4.10).
- Music is never paused/rewound across START and BEGIN; one shared looping element at 25% volume; Mute toggles only `audio.muted` and the chosen mute state carries into the run (Req 5.1–5.11).

### Optional, lightweight (only if a runner is later added)

If a test runner is introduced (none exists today — propose only as a small, clearly-labeled addition, not part of this change), two cheap example unit tests would be worthwhile:
- `emptyGame()` returns `goals: []`, empty `mushrooms`/`stack`/`summons`, `collected: 0`, `status: "playing"`.
- `createGame()` returns 3 distinct Goal species, each with `need === 2`.

These are concrete example tests, not property tests, matching the scope of the change.

## Documentation Updates (Requirement 6)

- **`README.md` Gameplay section:** change the first bullet so the 5 opening spores are described as appearing when the player presses **BEGIN or Play Again**, not "starts with". Keep the existing "If the field empties before the goals are done, 5 new spores appear." bullet and the count of 5 unchanged; change no other sentence.
- **`.kiro/steering/gameplay.md` "Rules to preserve":** replace "5 spores at the start" in the Field line with wording that names BEGIN or Play Again as when the opening spores are sown, and state that pressing START only opens the Instructions overlay and sows no spores. Keep the mid-run "whenever the field empties" rule and the count of 5 unchanged; change no other sentence.

# Implementation Plan: Instructions Screen Improvements

## Overview

Two small changes to the Instructions overlay, implemented in TypeScript/React and CSS as specified in design.md:

1. Left-align the instruction text by wrapping both paragraph groups in a `.notice-text` box and switching `.notice-body` to `text-align: left`. The smoke panel and BEGIN button stay centered.
2. Move all new-run initialization from START to BEGIN: add `emptyGame()` in `lib/game.ts`, share one `startRun()` between BEGIN and Play Again, guard BEGIN with `begunRef`, and limit the sowing effect to the Game screen.

The README and gameplay steering doc are updated to match. The project has no test runner and none is added; verification is `npm run build` plus the manual checks from design.md. The Mute button, music handling and all other game rules stay unchanged.

## Tasks

- [x] 1. Left-align the instruction text
  - [x] 1.1 Wrap the two paragraph groups in a `.notice-text` container
    - In the `Instructions` component in `app/page.tsx`, put both `.notice-group` divs inside one `<div className="notice-text">`
    - Keep the BEGIN `.line-btn` (with `autoFocus` and `onClick={onDismiss}`) as a direct child of `.notice-body`, after `.notice-text`
    - Do not change wording, paragraph grouping or the dialog's `role`, `aria-modal` and `aria-label`
    - _Requirements: 1.1, 1.4, 1.7, 2.1_

  - [x] 1.2 Update the notice alignment styles in `app/globals.css`
    - In `.notice-body`, change `text-align: center` to `text-align: left`; leave the flex column, `align-items: center`, `justify-content: center`, `text-wrap: balance` and `inset` unchanged
    - Add `.notice-text { max-width: 100%; }` next to the other notice rules
    - Leave `.notice`, `.notice::before`, `.notice-frame`, `.notice-group + .notice-group`, `.notice p`, `.notice .line-btn` and `.overlay` unchanged
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7_

- [x] 2. Move new-run initialization from START to BEGIN
  - [x] 2.1 Add `emptyGame()` to `lib/game.ts`
    - Export `emptyGame(): GameState` returning `{ mushrooms: [], stack: [], goals: [], summons: [], collected: 0, nextId: 1, status: "playing" }` with a one-line doc comment
    - Leave `createGame()`, `reseed()`, `clickMushroom()` and all constants unchanged
    - _Requirements: 2.2, 2.4, 2.6, 4.1_

  - [x] 2.2 Rework the screen-flow handlers in `app/page.tsx`
    - Import `emptyGame` from `@/lib/game` and use `useState<GameState>(() => emptyGame())` as the initial game state
    - Add `const begunRef = useRef(false);`
    - Add `startRun()`: `setGame(createGame())`, `setEventSpots({})`, `startRef.current = performance.now()`, `setScreen("game")`, `startMusic()`
    - Change `openInstructions()` to set `begunRef.current = false`, `setGame(emptyGame())`, `setEventSpots({})`, `setScreen("instructions")`
    - Change `beginPlay()` to return early if `begunRef.current` is true, otherwise set it to true and call `startRun()`
    - Change `playAgain()` to `setNewBest(false)` then `startRun()`, so Play Again bypasses the guard and shows no overlay
    - Do not change `toggleMute`, `MuteButton`, the audio effect, `startMusic`, `backToMenu`, `handleMushroomClick` or the results timing
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.7, 3.1, 3.2, 3.4, 3.5, 3.6, 3.7, 3.9, 4.3, 4.4, 5.1, 5.2, 5.3, 5.7, 5.9, 5.11_

  - [x] 2.3 Limit the sowing effect to the Game screen in `app/page.tsx`
    - In the "Sow spores whenever the field is empty" effect, replace `if (screen !== "game" && screen !== "instructions") return;` with `if (screen !== "game") return;`
    - Keep the rest of the effect and its `[screen, game]` dependencies unchanged, so the opening spores are sown on the first Game-screen render and the mid-run reseed still works
    - _Requirements: 2.3, 3.3, 4.2_

  - [ ]* 2.4 Write example unit tests for `emptyGame()` and `createGame()`
    - Only if a test runner already exists in the project; do not add a runner or dependency for this task
    - `emptyGame()` returns `goals: []`, empty `mushrooms`, `stack` and `summons`, `collected: 0`, `status: "playing"`
    - `createGame()` returns 3 distinct Goal species, each with `need === 2`
    - _Requirements: 2.2, 2.4, 3.2_

- [x] 3. Checkpoint - Ensure the build passes
  - Run `npm run build` and fix any TypeScript or lint errors. Ensure all tests pass, ask the user if questions arise.

- [x] 4. Update documentation
  - [x] 4.1 Update the Gameplay section of `README.md`
    - Rewrite the first clause of line 11 ("The garden starts with 5 spores at random spots on the open ground.") so it says the 5 spores appear at random spots on the open ground when the player presses BEGIN or Play Again; keep the rest of that bullet as is
    - Keep line 25 ("If the field empties before the goals are done, 5 new spores appear.") and every other sentence unchanged
    - _Requirements: 6.1, 6.2, 6.6, 6.7_

  - [x] 4.2 Update "Rules to preserve" in `.kiro/steering/gameplay.md`
    - On line 14, replace "5 spores at the start" with wording that names BEGIN or Play Again as when the 5 opening spores are sown, keeping "max 24 mushrooms" and "whenever the field empties mid-run"
    - State in that section that pressing START only opens the Instructions overlay and sows no spores
    - Leave every other sentence in the section unchanged
    - _Requirements: 6.3, 6.4, 6.5, 6.6, 6.7_

- [x] 5. Final verification
  - [x] 5.1 Run `npm run build` on the finished change
    - Confirm the build passes with no TypeScript or lint errors
    - Review the diff: in `app/globals.css` only the `.notice-body` `text-align` changed and `.notice-text` was added; in `lib/game.ts` only `emptyGame()` was added; in `app/page.tsx` only the `.notice-text` wrapper, `emptyGame` import and initial state, `begunRef`, `startRun`, `openInstructions`, `beginPlay`, `playAgain` and the sowing-effect guard changed
    - _Requirements: 1.7, 4.1, 4.6, 5.4, 5.10_

  - [x] 5.2 Run the manual checks from design.md at 1440×900 and 600×1000
    - Left-aligned text: one shared left edge across both groups, lines start at the notice body's left edge, which keeps its existing insets inside the smoke border (ragged right is fine), frame and panel unchanged, BEGIN centered, content vertically centered, nothing clipped and no scrollbar
    - START: overlay over the Game screen with focus on BEGIN; zero mushrooms, empty Stack, zero Visitors and an empty Goals bar, including after a window resize and after returning via Main Menu from a win and from a loss; clicks outside BEGIN and Mute change nothing
    - BEGIN (pointer and keyboard): 3 distinct Goals with 2 needed each, exactly 5 opening spores, timer starts at the press; a fast double click starts only one run
    - Play Again starts a run with no overlay; mid-run empty field reseeds 5 spores; win/loss, 1 s results hold, `M:SS.t` times and best-time storage unchanged
    - Music keeps playing through START and BEGIN without rewinding; Mute toggles only the muted state and the choice carries into the run
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.3, 2.4, 2.5, 2.6, 2.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.7, 3.8, 3.9, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 5.1, 5.2, 5.4, 5.5, 5.6, 5.8, 5.9_

## Notes

- Tasks marked with `*` are optional. Task 2.4 applies only if a test runner is added in a later change; this plan does not add one.
- design.md has no Correctness Properties section, so the plan has no property-based test tasks.
- Mushroom clicks during the overlay are already ignored by the `screen !== "game"` check in `handleMushroomClick`, so Requirement 2.7 needs no new code.
- Tasks 1.1, 2.2 and 2.3 all edit `app/page.tsx` and are placed in separate waves.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "2.1", "4.1", "4.2"] },
    { "id": 1, "tasks": ["2.2", "2.4"] },
    { "id": 2, "tasks": ["2.3"] },
    { "id": 3, "tasks": ["5.1"] },
    { "id": 4, "tasks": ["5.2"] }
  ]
}
```

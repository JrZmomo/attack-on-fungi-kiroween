# Implementation Plan

## Overview

This plan was written after implementation to record how the game was built. Each task below is already done and maps to commits in the Git history. The work happened as iterative agent chat requests in Kiro IDE, not by running these tasks from the spec.

## Tasks

- [x] 1. Project setup and game core
  - Create the Next.js App Router project with TypeScript, the MIT license and the README (commits `2e2ace7`, `d0f2af0`)
  - Add mushroom sprites per species and stage, and normalize them with `scripts/normalize-sprites.mjs` (`b380050`)
  - Add looping background music (`d0f2af0`) and start it from the start screen (`0391a53`)
  - _Requirements: 1.1, 10.1_

- [x] 2. Visual direction and typography
  - Moonlit gothic garden styling, Fraunces type, line-style buttons, light instructions overlay (`02d1ab3`, `1add556`, `07d32c1`, `2c8ab98`)
  - Illustrated start and game backgrounds (`f823543`, `f33daa6`)
  - _Requirements: 11.3, 13.1_

- [x] 3. Halloween events
  - Summon visitors with a smoke puff on matching pairs (`d0f2af0`), then place them anywhere on screen (`234c936`)
  - Animate events: roaming bat, spider and ghost, flickering pumpkin, smoking gravestone (`dc5a93f`)
  - Hold the finished garden for 1 second before results (`256531c`)
  - _Requirements: 1.4, 6.1, 6.2, 6.3_

- [x] 4. Start Screen and Instructions presentation
  - Frame the instructions in the smoke border artwork (`51e042a`)
  - Layered mouse parallax and floating bat, disabled for touch and reduced motion (`f91ea00`)
  - _Requirements: 11.1, 11.2, 12.1, 13.2_

- [x] 5. Free-form gameplay
  - Replace the planting grid with random free placement, the 24-mushroom limit and refills of 5 spores (`b32fa77`)
  - Add the 3-slot stack, pair clearing, loss on a full stack and 3 random goals of 2 each with a top goals bar (`b32fa77`)
  - Spread 1–4 spores only when a mature mushroom is collected, never on the run-ending click (`5b78916`)
  - Set mushrooms, stack slots and goal icons to their final sizes (`2691dbe`)
  - _Requirements: 2.1–2.6, 3.1–3.4, 4.1–4.4, 5.1–5.3_

- [x] 6. Results and Meet the Fungi
  - Add the gallery with credited Wikimedia Commons photos cropped to 512×512 WebP (`e7e946d`)
  - Redesign the Results Screen: heading, completion and best time, visitor counts, gallery in an overlay (`95b0842`)
  - Show common names under photos and move credits into the "Photos from Wikimedia Commons" popover (`195de3b`)
  - _Requirements: 7.1–7.4, 8.1–8.4, 9.1–9.5_

- [x] 7. Final polish
  - Fleur De Leah title and subtitle, START, title and subtitle at 1.5× their earlier size (`23326f8`, `87ab033`)
  - Keep music playing through results and the gallery (`195de3b`)
  - Two-group instructions text centered in the frame (`02674d1`)
  - _Requirements: 10.2, 10.3, 11.3, 12.1, 12.2_

## Notes

- All tasks are complete. No task is optional and none has a property-based test, because the project has no test runner.
- The commit hashes are the real commits that delivered each task. Some commits span more than one task, for example `d0f2af0` and `195de3b`.
- Later changes are not listed as tasks here: `6f839b2` (BEGIN-based start, left-aligned instructions) is covered by the `instructions-screen-improvements` spec, and `d0af1ca` fixed the gallery scrollbar.
- The dependency graph lists the tasks in the order their work landed in Git, one per wave. It records history rather than planned dependencies, and nothing is left to execute.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3"] },
    { "id": 3, "tasks": ["4"] },
    { "id": 4, "tasks": ["5"] },
    { "id": 5, "tasks": ["6"] },
    { "id": 6, "tasks": ["7"] }
  ]
}
```
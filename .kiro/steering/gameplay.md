---
inclusion: fileMatch
fileMatchPattern: ["lib/**/*.ts", "app/page.tsx"]
---

# Gameplay Conventions

Full requirements: #[[file:.kiro/specs/attack-on-fungi-nightfall/requirements.md]]

## Rules to preserve

- Stages: 0 spore → 1 bud → 2 young → 3 mature. A click grows one stage; a click on a mature mushroom collects it.
- Collecting spreads 1–4 spores (8 directions, free spots only). Growing does not spread. The run-ending click does not spread.
- Field: max 24 mushrooms, 5 spores sown when the player presses BEGIN or Play Again and whenever the field empties mid-run.
- START only opens the Instructions overlay: it sows no spores and picks no goals. All new-run state is set up at BEGIN or Play Again.
- Stack: 3 slots. The two newest matching items clear and summon that species' visitor. 3 items after clearing = loss.
- Goals: 3 different random visitors, 2 summons each. All met = win.
- Species → visitor: Spotted Cap → Evil Pumpkin, Sleepy Tall → Little Ghost, Shelf Fungus → Bat, Cheerful Cluster → Spider, Puffball → Gravestone.
- No visible timer during play. Time runs from BEGIN or Play Again to the ending click; best time is kept for wins only.

## Code conventions

- Rules and constants (`MAX_MUSHROOMS`, `STACK_SIZE`, `RESPAWN_COUNT`, goal counts) live in `lib/game.ts`. Change them there, not in the page.
- Game functions are pure and return new state; return the same object when nothing changes.
- Clicks are ignored unless `status === "playing"`.
- Visitors are decorative: they do not block clicks and never affect game state.
- Music is one shared `HTMLAudioElement`. Never pause or rewind it on screen changes; mute toggles `audio.muted` only.
- Keep the in-game copy consistent with the rules above (Instructions overlay text, README gameplay section).

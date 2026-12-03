# Requirements Document

## Introduction

Attack on Fungi: Nightfall is a single-player Halloween browser game. The player grows mushrooms in a night garden, collects mature ones into a 3-slot stack, and clears matching pairs to summon Halloween visitors. A run is won when the three goal visitors have each been summoned twice, and lost when the stack fills.

This document records the behavior that is implemented in the current code (`app/page.tsx`, `lib/game.ts`, `lib/assets.ts`, `app/globals.css`). It was written after the game was built, as the reference for future changes.

## Glossary

- **Species**: one of five mushroom kinds: Embercap, Moonveil, Duskwing, Hexlings, Hollowpuff.
- **Stage**: growth stage of a mushroom: 0 spore, 1 bud, 2 young, 3 mature.
- **Field**: the open ground on the game screen where mushrooms are placed.
- **Stack**: the 3-slot row of collected mushrooms at the bottom of the game screen.
- **Event / visitor**: the Halloween character summoned by a matching pair (Evil Pumpkin, Little Ghost, Bat, Spider, Gravestone).
- **Goal**: a visitor the player must summon a set number of times to win.

## Requirements

### Requirement 1: Screen flow

**User Story:** As a player, I want a clear path from the title to play and back, so that I can start, finish and replay a run without confusion.

#### Acceptance Criteria

1. WHEN the app opens THE SYSTEM SHALL show the Start Screen with the "Attack on Fungi" title, the "Nightfall" subtitle and a START button.
2. WHEN the player presses START THE SYSTEM SHALL show the Instructions overlay above an empty game field, without sowing spores or picking goals.
3. WHEN the player presses BEGIN on the Instructions overlay THE SYSTEM SHALL start a new run: pick the goals, sow the opening spores, start the run timer and enable play. Repeated BEGIN presses SHALL start only one run.
4. WHEN a run is won or lost THE SYSTEM SHALL keep the finished field on screen for 1 second and then show the Results Screen.
5. WHEN the player presses Play Again THE SYSTEM SHALL start a new run directly, without the Instructions overlay.
6. WHEN the player presses Main Menu THE SYSTEM SHALL return to the Start Screen.

### Requirement 2: Field and growth

**User Story:** As a player, I want mushrooms to appear and grow when I click them, so that I control the pace of the garden.

#### Acceptance Criteria

1. WHEN a run starts (BEGIN or Play Again) THE SYSTEM SHALL sow 5 spores of random species at random free spots on the field.
2. WHEN the player clicks a mushroom below stage 3 THE SYSTEM SHALL advance it one stage.
3. THE SYSTEM SHALL keep every mushroom inside the field and at least 0.85 × the mushroom size away from every other mushroom, and WHEN the field is resized THE SYSTEM SHALL move each mushroom that no longer fits to the nearest free spot, if one exists.
4. THE SYSTEM SHALL allow at most 24 mushrooms on the field at once.
5. IF the field becomes empty while the run is still playing THEN THE SYSTEM SHALL sow 5 new spores.
6. THE SYSTEM SHALL draw mushrooms lower on the field in front of mushrooms higher on the field.
7. THE SYSTEM SHALL keep the field at least one mushroom size tall, so a run can start on very short screens.

### Requirement 3: Collecting and spreading

**User Story:** As a player, I want collecting a mature mushroom to release new spores, so that the garden keeps growing as I play.

#### Acceptance Criteria

1. WHEN the player clicks a stage-3 mushroom THE SYSTEM SHALL remove it from the field and add its species to the end of the stack.
2. WHEN a mushroom is collected and the run is still playing THE SYSTEM SHALL spread 1 to 4 new spores around the spot it left, at most one per direction out of 8 directions, only on free spots, within the 24-mushroom limit.
3. WHEN a collection ends the run (win or loss) THE SYSTEM SHALL NOT spread spores.
4. THE SYSTEM SHALL NOT spread spores when a mushroom only matures without being collected.

### Requirement 4: Stack, pairs and summons

**User Story:** As a player, I want matching pairs to summon visitors, so that collecting in the right order matters.

#### Acceptance Criteria

1. WHEN the two newest stack items are the same species THE SYSTEM SHALL remove both and summon that species' visitor.
2. THE SYSTEM SHALL map species to visitors as: Embercap → Evil Pumpkin, Moonveil → Little Ghost, Duskwing → Bat, Hexlings → Spider, Hollowpuff → Gravestone.
3. IF the stack holds 3 items after pair clearing THEN THE SYSTEM SHALL end the run as lost.
4. WHILE the run is not playing THE SYSTEM SHALL ignore clicks on mushrooms.

### Requirement 5: Goals and winning

**User Story:** As a player, I want visible goals, so that I know which visitors to summon.

#### Acceptance Criteria

1. WHEN a run is created THE SYSTEM SHALL pick 3 different random visitors as goals, each needing 2 summons.
2. THE SYSTEM SHALL show the goals in a top bar with each visitor's image and the number still needed, or a check mark when done.
3. WHEN every goal has been summoned the required number of times THE SYSTEM SHALL end the run as won.

### Requirement 6: Halloween events on screen

**User Story:** As a player, I want summoned visitors to appear in the garden, so that each summon feels rewarding.

#### Acceptance Criteria

1. WHEN a visitor is summoned THE SYSTEM SHALL show it at a random on-screen spot below the top 90px, away from where the other visitors are at that moment, with a smoke puff at the spawn spot.
2. THE SYSTEM SHALL animate visitors by kind: the bat roams horizontally, the spider moves vertically, the ghost wanders diagonally, the pumpkin glows with a flickering candle and the gravestone releases smoke.
3. THE SYSTEM SHALL keep roaming visitors on screen and ignore pointer input on them.

### Requirement 7: Timing and best time

**User Story:** As a player, I want my completion time and best time, so that I can try to beat myself.

#### Acceptance Criteria

1. THE SYSTEM SHALL measure the run time from BEGIN (or Play Again) to the click that ends the run.
2. THE SYSTEM SHALL NOT show a timer during play.
3. WHEN a run is won faster than the best time stored now (including one saved by another tab after the page loaded), or no best time exists, THE SYSTEM SHALL store the new best time in `localStorage` and mark it as new on the Results Screen.
4. THE SYSTEM SHALL format times as `m:ss.t`.
5. IF the browser blocks storage THEN THE SYSTEM SHALL still run, keeping the best time only for the current page load.

### Requirement 8: Results Screen

**User Story:** As a player, I want a summary of my run, so that I can see how I did.

#### Acceptance Criteria

1. WHEN the run was won THE SYSTEM SHALL show a two-line heading, "You Won!" over "All summoning goals completed.", then the completion time and the best time.
2. WHEN the run was lost THE SYSTEM SHALL show a two-line heading, "You Lost!" over "All three collection slots are full.", without times.
3. THE SYSTEM SHALL show how many of each visitor were summoned, plus the total mushrooms collected and visitors summoned.
4. THE SYSTEM SHALL offer a "Meet the Fungi" entry, a Play Again button and a Main Menu button.

### Requirement 9: Meet the Fungi gallery

**User Story:** As a player, I want to see the real mushrooms behind each cartoon species, so that I learn something about real fungi.

#### Acceptance Criteria

1. WHEN the player opens "Meet the Fungi" THE SYSTEM SHALL show a dialog with one card per species in a horizontally scrolling row.
2. THE SYSTEM SHALL show on each card the cartoon sprite with its game name, the real photo with its common name, the scientific name and one fact.
3. THE SYSTEM SHALL show "Photos from Wikimedia Commons" at the bottom, and WHEN it is pressed THE SYSTEM SHALL toggle a popover listing each photo's photographer, source link, license link and the modification note.
4. WHEN the player presses Escape THE SYSTEM SHALL close the credits popover if open, otherwise close the dialog.
5. WHEN the player clicks outside the dialog or presses Close THE SYSTEM SHALL close it and return focus to the "Meet the Fungi" button.
6. WHILE the dialog is open THE SYSTEM SHALL keep keyboard focus away from the Results Screen behind it.

### Requirement 10: Background music

**User Story:** As a player, I want atmospheric music that I can mute, so that I can choose how the game sounds.

#### Acceptance Criteria

1. WHEN the app opens THE SYSTEM SHALL try to play the looping background track at 25% volume, and IF the browser blocks autoplay THEN THE SYSTEM SHALL start it on the first pointer press or key press.
2. THE SYSTEM SHALL keep the music playing without restarting across the Start, Instructions, game, Results and gallery views.
3. WHEN the player presses the mute button on the Start Screen or game screen, including while the Instructions overlay is shown, THE SYSTEM SHALL toggle muting without stopping playback.

### Requirement 11: Start Screen presentation

**User Story:** As a player, I want an atmospheric title screen, so that the game sets its mood from the first moment.

#### Acceptance Criteria

1. THE SYSTEM SHALL render the Start Screen from layered artwork (background, rear, midground, foreground) with a floating bat.
2. WHILE the pointer is a hover-capable mouse and reduced motion is not requested THE SYSTEM SHALL shift the rear, midground and foreground layers against the pointer by up to 6px, 12px and 22px.
3. THE SYSTEM SHALL set the title and subtitle in Fleur De Leah and the rest of the UI in Fraunces.

### Requirement 12: Instructions overlay

**User Story:** As a new player, I want short rules before I start, so that I understand the goal.

#### Acceptance Criteria

1. THE SYSTEM SHALL show the rules inside the smoke frame artwork over a translucent purple panel, in two groups: how to play (growth, spreading and collecting) and the objective (pairs, goals and the 3-slot limit).
2. THE SYSTEM SHALL left-align the rules so both groups share one left edge, vertically center the text and the BEGIN button inside the frame, and focus BEGIN when the overlay opens.

### Requirement 13: Layout and accessibility

**User Story:** As a player on any screen size, I want the game to fit and stay usable.

#### Acceptance Criteria

1. THE SYSTEM SHALL scale mushrooms, stack slots and visitors to the viewport, and switch the Start Screen title layout on portrait screens.
2. WHEN the user requests reduced motion THE SYSTEM SHALL shorten animations to a single near-instant run and disable the Start Screen parallax.
3. THE SYSTEM SHALL give icon buttons, mushrooms, goals and dialogs accessible labels.

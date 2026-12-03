# Requirements Document

## Introduction

This spec covers two small changes to the Instructions overlay of Attack on Fungi: Nightfall.

1. The instruction text is currently centered (`text-align: center` on `.notice-body` in `app/globals.css`). It will be left-aligned, while the smoke-frame panel and the BEGIN button stay centered and every other visual property stays as it is.
2. Today, pressing START calls `openInstructions()` in `app/page.tsx`, which calls `createGame()` (picking the 3 random Goals), and the sowing effect runs while `screen` is `"instructions"`. As a result the Goals and the 5 opening spores appear behind the overlay before the player presses BEGIN. After this change, START only opens the Instructions overlay. The Goals are picked, the opening spores appear, and the run timer starts when the player presses BEGIN.

Everything else (game rules in `lib/game.ts`, Play Again, Main Menu, results, gallery, visitors, mute and background music) stays unchanged. The earlier spec in `.kiro/specs/attack-on-fungi-nightfall/` describes the previous behavior and is not modified by this spec; where the two differ, this spec describes the new behavior.

## Glossary

- **Game_App**: the single client page in `app/page.tsx` that holds screen state, run state, timing and audio.
- **Start_Screen**: the title screen with the "Attack on Fungi" title, the "Nightfall" subtitle and the START button.
- **START_Button**: the button on the Start_Screen labelled "Start".
- **Instructions_Overlay**: the "How to play" dialog shown over the Game_Screen, made of the smoke frame artwork (`instruction_frame.png`), the translucent purple panel, the Instruction_Text and the BEGIN_Button.
- **Instruction_Text**: the four rule sentences inside the Instructions_Overlay, in two groups of two paragraphs.
- **Notice_Body**: the text area inside the smoke border of the Instructions_Overlay that holds the Instruction_Text and the BEGIN_Button.
- **BEGIN_Button**: the button labelled "Begin" inside the Instructions_Overlay.
- **Game_Screen**: the garden screen with the Goals_Bar, the Field, the Stack, summoned Visitors and the Mute_Button.
- **Goals_Bar**: the bar at the top of the Game_Screen (`header.hud` holding the `ul.goals` list in `app/page.tsx`, styled by `.hud` and `.goals` in `app/globals.css`) that renders one Goal_Item per Goal in the game state.
- **Goal_Item**: one entry of the Goals_Bar (`li.goal`), showing a Goal's Visitor image and the number of summons still needed, or a check mark once the Goal is met.
- **Field**: the open ground on the Game_Screen where mushrooms are placed.
- **Stage**: the growth stage of a mushroom in `lib/game.ts`: 0 (spore), 1 (bud), 2 (young) or 3 (mature).
- **Spore**: a mushroom at Stage 0.
- **Mushroom_Size**: the mushroom box size in px (`--m` in `app/globals.css`, `size` from `measureField()` in `app/page.tsx`), used for spacing between mushrooms.
- **Opening_Spores**: the `RESPAWN_COUNT` (5) Spores sown on the empty Field at the start of a Run.
- **Stack**: the 3-slot row of collected mushrooms at the bottom of the Game_Screen.
- **Visitor**: a Halloween character summoned by a matching pair.
- **Goal**: a Visitor the player must summon 2 times to win.
- **Run**: one play session, from the moment the Run_Timer starts until the Ending_Click.
- **New_Run_State**: the state a Run starts from: 3 different Goals picked at random, the Opening_Spores on the Field, an empty Stack, zero Visitors, a collected count of 0, and a started Run_Timer.
- **Run_Timer**: the hidden measurement of elapsed time for a Run (`startRef` in `app/page.tsx`, set from `performance.now()`), used for the Completion_Time and Best_Time.
- **Ending_Click**: the mushroom click that ends a Run as won or lost.
- **Completion_Time**: the elapsed milliseconds from the Run_Timer start to the Ending_Click of a Run.
- **Best_Time**: the lowest Completion_Time of a won Run, stored in the browser's `localStorage` under the key `attack-on-fungi-nightfall:best-ms`.
- **Results_Screen**: the screen shown after a Run ends, with the result heading, the times (won Runs only), the per-Visitor summon counts, the tally line, the Meet the Fungi entry and the Play_Again_Button and Main_Menu_Button.
- **Play_Again_Button**: the button labelled "Play Again" on the Results_Screen.
- **Main_Menu_Button**: the button labelled "Main Menu" on the Results_Screen.
- **Fungi_Gallery**: the "Meet the Fungi" overlay opened from the Results_Screen.
- **Mute_Button**: the speaker icon button in the top-left corner of the Start_Screen and the Game_Screen that toggles the muted state of the Background_Music.
- **Background_Music**: the single shared looping `HTMLAudioElement` playing the music track.

## Requirements

### Requirement 1: Left-aligned instruction text

**User Story:** As a player, I want the rules to read as a left-aligned block, so that the sentences are easier to scan.

#### Acceptance Criteria

1. WHILE the Instructions_Overlay is shown, THE Instructions_Overlay SHALL left-align every line of the Instruction_Text, across both paragraph groups, so that the left edge of the first glyph on each line lies within 1 px of a single shared left edge, measured at desktop (1440×900) and portrait (600×1000) viewport sizes.
2. WHILE the Instructions_Overlay is shown, THE Instructions_Overlay SHALL place the Instruction_Text block inside the Notice_Body within the centered panel, with the Notice_Body keeping its existing insets inside the smoke border, unchanged by this change, so that those insets provide consistent horizontal padding, and with the first glyph of every Instruction_Text line starting within 1 px of the Notice_Body left content edge, at desktop (1440×900) and portrait (600×1000) viewport sizes; the right ends of wrapped lines may be ragged, and the Instruction_Text block is not required to be horizontally centered to any pixel tolerance.
3. WHILE the Instructions_Overlay is shown, THE Instructions_Overlay SHALL keep the smoke frame and purple panel centered horizontally and vertically in the viewport, with the rendered position and size of each within 1 px of their values before this change, at desktop (1440×900) and portrait (600×1000) viewport sizes.
4. WHILE the Instructions_Overlay is shown, THE Instructions_Overlay SHALL keep the BEGIN_Button horizontally centered within the Notice_Body, with the horizontal center of the BEGIN_Button within 1 px of the horizontal center of the Notice_Body, at desktop (1440×900) and portrait (600×1000) viewport sizes.
5. WHILE the Instructions_Overlay is shown, THE Instructions_Overlay SHALL keep the combined Instruction_Text and BEGIN_Button content vertically centered inside the Notice_Body, with the vertical center of that content within 1 px of the vertical center of the Notice_Body, at desktop (1440×900) and portrait (600×1000) viewport sizes.
6. WHILE the Instructions_Overlay is shown, THE Instructions_Overlay SHALL keep every line of the Instruction_Text and the whole BEGIN_Button inside the Notice_Body bounds, with no clipped text and no scrollbar, at desktop (1440×900) and portrait (600×1000) viewport sizes.
7. THE Instructions_Overlay SHALL keep these properties identical to their computed values before this change: the wording, paragraph grouping, font family, font size, font weight, line height, text color, text shadow, spacing between groups, BEGIN_Button styling, overlay tint and blur, frame artwork, panel color and opening animation of the Instructions_Overlay.

### Requirement 2: START opens the Instructions_Overlay only

**User Story:** As a player, I want START to just show me the rules, so that nothing happens in the garden before I am ready.

#### Acceptance Criteria

1. WHEN the player presses the START_Button, THE Game_App SHALL show the Instructions_Overlay on top of the Game_Screen, with the Game_Screen visible behind it, and with keyboard focus on the BEGIN_Button so that a single Enter or Space key press activates the BEGIN_Button.
2. WHEN the player presses the START_Button, THE Game_App SHALL open the Instructions_Overlay as its only effect, with no Goals picked, no Spores sown and the Run_Timer not started.
3. WHILE the Instructions_Overlay is shown, THE Game_App SHALL show zero mushrooms on the Field at every moment from the START_Button press until the BEGIN_Button press, however long the Instructions_Overlay stays open and including after the browser window is resized.
4. WHILE the Instructions_Overlay is shown, THE Game_App SHALL show all Stack slots empty, zero Visitors and zero Goal_Items, including when the Start_Screen was reached through the Main_Menu_Button after an earlier Run that ended in either a win or a loss.
5. WHILE the Instructions_Overlay is shown, THE Game_App SHALL keep the Run_Timer not started, so that the Completion_Time of the following Run excludes all time spent on the Instructions_Overlay.
6. WHILE the Instructions_Overlay is shown, THE Goals_Bar SHALL render the `header.hud` container and its empty `ul.goals` list with the layout and styling of `.hud` and `.goals` in `app/globals.css` unchanged, so that the only visible part of the Goals_Bar is its 1 px `--gold-faint` bottom border and background wash, centered horizontally at the top of the Game_Screen, with a width equal to the `.hud` left and right padding (2 × `clamp(10px, 3cqw, 36px)`) within 1 px and a height of 11 px (10 px bottom padding plus the 1 px border) within 1 px.
7. WHILE the Instructions_Overlay is shown, IF the player clicks, taps or presses a key anywhere outside the BEGIN_Button and the Mute_Button, THEN THE Game_App SHALL leave the Field, the Stack, the Visitors, the Goals_Bar and the Run_Timer unchanged and keep the Instructions_Overlay shown.

### Requirement 3: BEGIN starts the Run

**User Story:** As a player, I want the garden to come alive when I press BEGIN, so that my time counts only from when I actually start playing.

#### Acceptance Criteria

1. WHEN the player presses the BEGIN_Button, THE Game_App SHALL close the Instructions_Overlay and initialize the New_Run_State as described in criteria 2 to 5.
2. WHEN the player presses the BEGIN_Button, THE Game_App SHALL pick 3 different Goals at random from the 5 Visitor types, each needing 2 summons, with the existing goal rules (`createGame` in `lib/game.ts`), and THE Goals_Bar SHALL show one Goal_Item for each of those 3 Goals with 2 summons still needed.
3. WHEN the player presses the BEGIN_Button, THE Game_App SHALL sow the Opening_Spores on the Field with the existing sowing rules (`reseed` in `lib/game.ts`): `RESPAWN_COUNT` (5) Spores, each of a randomly chosen species, each at a random free spot where the mushroom box lies fully inside the Field horizontally, the foot point lies inside the Field vertically, and the foot point is at least 0.85 × Mushroom_Size from the foot point of every other mushroom.
4. WHEN the player presses the BEGIN_Button, THE Game_App SHALL start the Run with all Stack slots empty, zero Visitors, a collected count of 0 and a summon count of 0 for each of the 5 Visitor types.
5. WHEN the player presses the BEGIN_Button, THE Game_App SHALL start the Run_Timer from the moment of that press, with the Run_Timer reading 0 ms at the press.
6. THE Game_App SHALL record the Completion_Time of a Run started with the BEGIN_Button as the elapsed milliseconds from the BEGIN_Button press to the Ending_Click, so that any time the Instructions_Overlay was displayed adds 0 ms to the Completion_Time.
7. WHEN the player activates the focused BEGIN_Button with the keyboard (Enter or Space), THE Game_App SHALL close the Instructions_Overlay and initialize the New_Run_State with the same outcomes as criteria 1 to 5 for a pointer press.
8. WHILE a Run started with the BEGIN_Button is in progress (the Instructions_Overlay is closed and the Run is neither won nor lost), THE Game_App SHALL respond to each mushroom click under the existing game rules: a mushroom at Stage 0, 1 or 2 advances one Stage, and a mushroom at Stage 3 is collected.
9. IF the BEGIN_Button is activated more than once for the same opening of the Instructions_Overlay (for example by a fast double click), THEN THE Game_App SHALL start exactly one Run, pick exactly one set of 3 Goals, sow exactly one set of Opening_Spores, and keep the Run_Timer start at the first activation.

### Requirement 4: Preserved gameplay behavior

**User Story:** As a player, I want the rest of the game to behave exactly as before, so that the change does not affect how I play.

#### Acceptance Criteria

1. THE Game_App SHALL keep the rules and constants in `lib/game.ts` unchanged: growth through Stages 0 to 3 at one Stage per click with no spreading on growth; collecting a Stage 3 mushroom on click; after each collect that does not end the Run, spreading a random target of 1–4 Spores to free spots in up to 8 directions around the collected mushroom, limited by free spots and the Field limit; no spreading on the Ending_Click; a 24-mushroom Field limit; a 3-slot Stack; a summon when the two newest Stack items match; 3 different Goals of 2 summons each; a win when all Goals are met; and a loss when the Stack holds 3 items after clearing.
2. IF the Field becomes empty while a Run is in progress and before the Ending_Click, THEN THE Game_App SHALL sow `RESPAWN_COUNT` (5) new Spores at random free spots on the Field, as before this change.
3. WHEN the player presses the Play_Again_Button, THE Game_App SHALL start a new Run directly, without showing the Instructions_Overlay, with an empty Stack, zero Visitors, 3 different Goals picked at random for the new Run, the Opening_Spores sown on the Field and the Run_Timer started at the Play_Again_Button press, as before this change.
4. WHEN the player presses the Main_Menu_Button, THE Game_App SHALL show the Start_Screen and keep the stored Best_Time unchanged, as before this change.
5. WHEN the Ending_Click occurs, THE Game_App SHALL ignore further mushroom clicks, keep the finished Field on screen for 1 second (1000 ms), then show the Results_Screen with the summon count for each of the 5 Visitor types, the number of mushrooms collected and the total number of summons in the Run.
6. THE Game_App SHALL keep the layouts and styling of the Start_Screen, Game_Screen, Results_Screen and Fungi_Gallery unchanged at desktop (1440×900) and portrait (600×1000) viewport sizes, apart from the Instruction_Text alignment in Requirement 1.
7. WHEN the Results_Screen is shown for a won Run, THE Game_App SHALL display the Completion_Time and the Best_Time in M:SS.t format (whole minutes, two-digit seconds and tenths of a second, rounded down to the tenth).
8. WHEN a Run is won with a Completion_Time lower than the stored Best_Time, or with no stored Best_Time, THE Game_App SHALL store that Completion_Time, rounded to whole milliseconds, as the new Best_Time and show the "New" badge next to the Best_Time on the Results_Screen.
9. WHEN the Game_App opens, THE Game_App SHALL load the stored Best_Time if the stored value is a finite number greater than 0, so that the Best_Time persists across page reloads in the same browser.
10. IF a Run ends as lost, THEN THE Game_App SHALL show the Results_Screen without a Completion_Time or Best_Time and leave the stored Best_Time unchanged.

### Requirement 5: Preserved background music behavior

**User Story:** As a player, I want the music to keep playing smoothly through these screens, so that the mood is not broken.

#### Acceptance Criteria

1. WHEN the player presses the START_Button, THE Game_App SHALL keep the Background_Music playing from its current playback position, without pausing it, rewinding it to 0 seconds or changing its muted state.
2. WHEN the player presses the BEGIN_Button, THE Game_App SHALL resume the Background_Music from its current playback position if the Background_Music is paused, and otherwise keep the Background_Music playing from its current playback position without rewinding it to 0 seconds.
3. WHEN the player presses the BEGIN_Button, THE Game_App SHALL initialize the New_Run_State while leaving the playback, playback position and muted state of the Background_Music unchanged.
4. WHILE the Instructions_Overlay is shown, THE Game_App SHALL keep the Mute_Button rendered on the Game_Screen in the same position and keyboard focus order as before this change, with the accessible label "Mute music" when the Background_Music is unmuted and "Unmute music" when the Background_Music is muted.
5. WHEN the Game_App opens, THE Game_App SHALL make one attempt to start the Background_Music immediately.
6. IF the browser rejects the playback attempt made when the Game_App opens, THEN THE Game_App SHALL wait for the first `pointerdown` or `keydown` event anywhere on the page (including a press of the START_Button), remove both listeners at that event, and make one further playback attempt if the Background_Music is still paused.
7. IF the browser rejects the playback attempt made when the player presses the BEGIN_Button, THEN THE Game_App SHALL ignore the rejection without showing an error message or retrying, and still close the Instructions_Overlay and initialize the New_Run_State.
8. WHILE the Instructions_Overlay is shown, WHEN the player activates the Mute_Button, THE Game_App SHALL toggle only the muted state of the Background_Music, leaving the playback, the playback position, the Instructions_Overlay, the Run_Timer and the Field unchanged.
9. WHEN the player presses the BEGIN_Button after toggling the Mute_Button while the Instructions_Overlay was shown, THE Game_App SHALL keep the muted state that the player chose.
10. THE Game_App SHALL play the Background_Music through one shared `HTMLAudioElement`, created once when the Game_App opens, with looping enabled and volume set to 25%.
11. WHEN the player presses the START_Button or the BEGIN_Button, THE Game_App SHALL reuse the shared Background_Music element, with no second audio element created and no overlapping playback started.

### Requirement 6: Documentation consistency

**User Story:** As a maintainer, I want the docs to match the new flow, so that future changes start from accurate information.

#### Acceptance Criteria

1. THE Gameplay section of `README.md` SHALL state that the 5 Opening_Spores appear at random spots on the open ground when the player presses BEGIN or Play Again.
2. THE Gameplay section of `README.md` SHALL contain no statement that the Opening_Spores appear when the player presses START, while the Instructions_Overlay is shown, or at any time before BEGIN or Play Again is pressed.
3. THE "Rules to preserve" section of `.kiro/steering/gameplay.md` SHALL state that the 5 Opening_Spores are sown when the player presses BEGIN or Play Again.
4. THE "Rules to preserve" section of `.kiro/steering/gameplay.md` SHALL state that pressing START only opens the Instructions_Overlay and sows no Opening_Spores.
5. THE "Rules to preserve" section of `.kiro/steering/gameplay.md` SHALL replace the words "5 spores at the start" in the line "Field: max 24 mushrooms, 5 spores at the start and whenever the field empties mid-run." with wording that names BEGIN or Play Again as the moment the Opening_Spores are sown.
6. THE Gameplay section of `README.md` and the "Rules to preserve" section of `.kiro/steering/gameplay.md` SHALL each keep their existing rule that 5 new spores appear when the field empties during a Run ("before the goals are done" in `README.md`, "mid-run" in `.kiro/steering/gameplay.md`), with the count of 5 unchanged.
7. THE documentation change SHALL leave every other sentence in the Gameplay section of `README.md` and in the "Rules to preserve" section of `.kiro/steering/gameplay.md` unchanged, so that a diff shows edits only to sentences that describe when the Opening_Spores appear or what START does.

---
inclusion: fileMatch
fileMatchPattern: ["app/**/*.css", "app/**/*.tsx"]
---

# Visual Design Principles

## Mood

A moonlit Halloween garden: cute cartoon mushrooms in a dark, painterly night scene. Spooky but friendly, calm rather than loud.

## Palette

Use the tokens in `:root` of `app/globals.css` instead of new hex values:

- Night: `--navy-950` to `--navy-700`, purple panels such as `rgba(30, 16, 54, 0.72)`.
- Accents: `--gold` for headings, dividers and line buttons; lavender (`196, 182, 232`) in the gallery.
- Text: `--parchment` for primary text, `--parchment-dim` for secondary text.
- Warm light: `--lantern` for glows.

## Typography

- Fleur De Leah (`--font-gothic`) only for the "Attack on Fungi" title and "Nightfall" subtitle.
- Fraunces (`--font-display`) for everything else, weight 400–500, with letter-spaced uppercase for buttons and labels.

## Components

- Buttons are text "line buttons" (`.line-btn`) with thin gold rules on each side, not filled boxes.
- Overlays keep the scene visible behind a light tint and blur.
- The Instructions overlay uses the `instruction_frame.png` smoke artwork with a translucent purple panel; text stays inside the smoke border.
- Keep copy short. No extra headings, icons or labels unless asked.

## Motion

- Motion is ambient: parallax on the start screen, floating bat, roaming visitors, candle flicker, gravestone smoke, smoke puffs on summon.
- Respect `prefers-reduced-motion` and touch devices: no parallax, near-instant animations.

## Layout

- Size game elements with container units so they scale with the viewport (`--m` mushrooms, `--slot` stack, `--ev` visitors).
- Check both landscape desktop and portrait layouts; the start title switches layout under `max-aspect-ratio: 1/1`.
- Keep the top 90px clear for the goals bar.

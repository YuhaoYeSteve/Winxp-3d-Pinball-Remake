# PinballEmbed

## Overview
- Playable embed that handles iframe rendering inside the shell once the shell decides it should mount.
- Lives inside the shell and inherits the shell aspect box.

## Iframe
- Source: `https://online-pinball.com/games/pinball/SpaceCadetPinball.html`.
- This is the implementation source for the clone.
- The early design draft recorded an outer embed page URL; keep that historical draft unchanged and treat this spec as the current source-of-truth for implementation.
- Title: `Play 3D Pinball: Space Cadet`.
- Size: `100%` width and `100%` height.
- Border: `0`.

## Structure
- Desktop renders an aspect-box wrapper first, then swaps the loading placeholder for the iframe in the same footprint.
- The fullscreen trigger stays inside the shell chrome, not inside the iframe document.

## Loading State
- Show a loading placeholder while the iframe resolves.
- Preserve the shell footprint so the `4 / 3` box does not collapse.

## Error State
- Replace the iframe with an inline error panel if the embed cannot load.
- Offer an open-in-new-tab fallback without breaking the shell layout.

## State
- Track whether the iframe is loading and whether the embed has failed.
- Fullscreen failure is handled as a non-blocking action state and returns to the normal shell view.

## Responsive Behavior
- Desktop shows the playable iframe immediately inside the shared `4 / 3` shell box.
- Mobile reuses the same iframe, loading, and error treatments after the shell opts into rendering it.

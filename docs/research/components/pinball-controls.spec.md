# PinballControls

## Overview
- Compact controls summary for the cloned game area.
- Mirrors the source page mappings without adding extra actions.
- Planned as a standalone section below the game shell, not as controls embedded inside the shell chrome.

## Heading
- Text: `Controls`.
- Typography: `20px`, `700`, `28px`, white.
- Margin bottom: `16px`.

## Layout
- Desktop layout uses `3` columns.
- Desktop gap is `16px`.
- Desktop renders the controls as a separate block beneath the shell with `8` total mappings.
- Entries remain readable when stacked on smaller screens.

## Structure
- Order stays: section heading -> controls grid -> individual key/action entries.
- Each entry contains one key cap and one action label.
- Render only the listed mappings; do not add extra tips, paragraphs, or new actions in this component spec.
- Keep the controls visually outside the shell so the desktop reference matches the planned page topology.

## Entries
- `Z` -> `Left Flipper`
- `/` -> `Right Flipper`
- `Space` -> `Launch Ball / Plunger`
- `X` -> `Nudge Left`
- `.` -> `Nudge Right`
- `Up Arrow` -> `Nudge Up`
- `F2` -> `New Game`
- `F3` -> `Pause`

## Responsive Behavior
- Desktop keeps the `3`-column grid.
- Smaller screens may reduce column count, but entries keep the same order and stay within the card without horizontal overflow.

## State
- This section is static reference content and has no loading, error, or expanded/collapsed state.

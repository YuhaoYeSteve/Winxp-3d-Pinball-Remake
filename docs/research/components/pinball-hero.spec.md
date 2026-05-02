# PinballHero

## Overview
- Presentational hero block for the cloned game area.
- Renders the label row, main title, and subtitle exactly as observed.

## Exact Content
- Labels: `Free`, `Play in Browser`
- Title: `3D Pinball: Space Cadet`
- Subtitle: `The Windows pinball game bundled with Windows 95-XP, playable in your browser.`

## Structure
- Render order is fixed: label row -> title -> subtitle.
- The two labels stay in the same row before the title when horizontal space allows.
- This block is static content only and does not own loading, error, or interactive state.

## Computed Styles
- Title: `36px` size, `40px` line height, white.
- Subtitle: `16px` size, `24px` line height, white at `0.6` opacity.
- Label: `14px`, `500`, `20px` line height, `4px` radius, padding `2px 8px`.

## Label Colors
- `Free`: text `oklch(0.792 0.209 151.711)`, background `oklab(0.723 -0.18885 0.110891 / 0.2)`.
- `Play in Browser`: text `rgb(192, 132, 252)`, background `oklab(0.626834 0.129728 -0.192994 / 0.2)`.

## Responsive Behavior
- Keep the content stack left-aligned across breakpoints.
- Allow the label row to wrap if needed on narrower widths, while preserving label text unchanged.
- The subtitle stays directly below the title and should not split into a separate side-by-side layout.

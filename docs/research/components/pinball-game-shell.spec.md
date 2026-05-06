# PinballGameShell

## Overview
- Outer shell that frames the embedded game and fullscreen affordance.
- Keeps the desktop game area visually centered and stable.
- Owns the small-screen warning card and the `Try Anyway` opt-in state before the embed is mounted.

## Structure
- Order stays: shell wrapper -> desktop embed surface -> fullscreen button overlay.
- On small screens, the same shell slot swaps the desktop embed surface for the warning card until the user opts in.
- The shell owns the warning-card copy and `Try Anyway` state; `PinballEmbed` only renders iframe-related states after the shell mounts it.
- The same shell footprint is reused for loading and error content so the page does not jump.

## Desktop Shell
- Background: black.
- Border radius: `16px`.
- Overflow: `hidden` to clip the embedded iframe content to the shell bounds.
- Shadow: `0 25px 50px -12px oklab(0.380736 0.0952462 -0.136054 / 0.2)`.
- Margin bottom: `32px`.
- Aspect ratio: `4 / 3`.

## Fullscreen Button
- Position: absolute, `top: 16px`, `right: 16px`.
- Padding: `8px 16px`.
- Border radius: `8px`.
- Background: black at `0.8` opacity.
- Typography: `14px`, `500`, white.

## State Expectations
- Desktop normal, loading, and error states all stay inside the same rounded shell.
- Small screens start in a warning-card state owned by the shell and only transition to the embed after `Try Anyway`.
- Fullscreen is an overlay affordance on the shell container and should not change the shell's non-fullscreen metrics.

## Mobile Fallback
- Hide the desktop shell with the small-screen utility class.
- Replace the desktop embed surface with the warning card on small screens.
- Reveal the embed only after the user presses `Try Anyway`.
- Keep the warning card and post-opt-in embed mutually exclusive within the shell slot.

## Responsive Behavior
- Desktop and tablet keep the centered shell presentation with the shared `4 / 3` frame.
- Small screens switch from the desktop shell to the warning-card-first flow instead of squeezing the shell by default.

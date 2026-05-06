# Space Cadet Game Area Behaviors

## Desktop
- The game is immediately visible on desktop.
- The iframe source is `https://online-pinball.com/games/pinball/SpaceCadetPinball.html`.
- This implementation source is the current build target for the clone.
- The historical design draft recorded an earlier outer embed address; keep that draft unchanged as design history.
- The fullscreen button sits at the top-right of the shell.
- The shell keeps an aspect ratio close to `4 / 3`.

## Mobile
- The desktop shell is hidden with a small-screen utility class.
- A warning card replaces the shell before the user opts in.
- The card text is `Best on Desktop`, `Requires keyboard (Z, /, Space).`, `Try Anyway`, and `Or connect a Bluetooth keyboard`.
- Clicking `Try Anyway` reveals the embedded game.

## Error Handling
- If the embed fails, show an inline error state inside the shell with an open-in-new-tab fallback.
- If fullscreen fails, keep the normal shell view without crashing or throwing a visible exception.

## Controls
- `Z` -> `Left Flipper`
- `/` -> `Right Flipper`
- `Space` -> `Launch Ball / Plunger`
- `X` -> `Nudge Left`
- `.` -> `Nudge Right`
- `Up Arrow` -> `Nudge Up`
- `F2` -> `New Game`
- `F3` -> `Pause`

# Space Cadet Game Shell Design

## Goal

Build a focused clone of the game area from `https://online-pinball.com/play/space-cadet-pinball/` using the existing Next.js template. The first version prioritizes a visually close game shell plus a truly playable embedded game, not a local reimplementation of the Space Cadet engine.

## Scope

### In Scope

- Recreate the visible game-area shell rather than the entire original page
- Use a playable embedded game as the core of the experience
- Rebuild the title, subtitle, rounded black game container, fullscreen control, and a compact controls hint area
- Support desktop-first responsive behavior with a reasonable mobile fallback
- Preserve the original page's real text where it is used in the cloned shell

### Out of Scope

- Rebuilding the surrounding site chrome, sidebar, related guides, or footer
- Reimplementing the Space Cadet game engine locally
- Downloading or repackaging the original game assets into this first version
- Perfect parity for every mobile interaction detail
- Full SEO or accessibility parity with the source site

## Observed Source Structure

The source page's game area is composed of:

- A title area with a small metadata row, a large heading, and a short descriptive subtitle
- A black rounded game container with overflow hidden and large shadow
- An embedded `iframe` that points to `https://pinball.alula.me/`
- A separate fullscreen button associated with the embedded game
- Supporting controls and explanatory copy below the game

This confirms that the source site's playable experience already relies on an embedded game surface rather than a locally rendered Pinball implementation.

## Recommended Approach

Use an embedded playable game inside a faithfully rebuilt shell component.

### Why This Approach

- It best matches the user's intent to "clone the game" quickly while still delivering a playable result
- It matches the source page's own architecture
- It keeps implementation risk low for the first delivery
- It preserves a clean upgrade path toward a future local-hosted or fully self-contained version

## Page Architecture

The cloned page will be a focused single-column layout centered on the game experience.

### Top-Level Layout

- `page.tsx` assembles the full experience
- A page wrapper provides the background, horizontal padding, and centered max width
- The hero block sits above the game container
- The game shell sits below the hero block
- A compact controls section sits below the game shell

### Visual Priorities

- Match the game-area shell before extending more content
- Preserve the black rounded container and large drop shadow
- Keep the overall feel clean and centered, with desktop as the primary target

## Component Design

### `PinballHero`

Responsibilities:

- Render the metadata chips or labels that reflect "Free" and "Play in Browser"
- Render the main heading "3D Pinball: Space Cadet"
- Render the subtitle text from the source page

Constraints:

- Purely presentational
- Uses static content copied from the source
- Keeps a narrow, readable width above the game shell

### `PinballGameShell`

Responsibilities:

- Provide the rounded black outer frame
- Apply the main drop shadow and overflow clipping
- Define the desktop-first max width and spacing rules
- Host the embedded game and shell controls

Constraints:

- Visual shell only; no direct game logic
- Must be reusable if the embedded source changes later

### `PinballEmbed`

Responsibilities:

- Render the playable `iframe`
- Track loading and failure states
- Expose fullscreen behavior for the embedded container
- Provide a clear fallback when the embed cannot load

State:

- `isLoading`
- `hasError`
- `isFullscreen`

Behavior:

- Show a loading placeholder until the embed is ready
- Show a failure panel with an "open in new tab" style fallback if the embed fails
- Attempt fullscreen on the shell container or iframe wrapper
- Fail safely if fullscreen is blocked or unsupported

### `PinballControls`

Responsibilities:

- Render a compact controls reference for immediate usability
- Focus on the keys needed to start and play

Initial Content:

- Left and right flippers
- Launch/plunger
- Nudges
- New game and pause keys

Constraints:

- Intentionally smaller in scope than the source page's full descriptive sections
- Can be expanded later into full `Controls`, `About`, and `Tips` blocks

## Data Model

The first version should use static configuration rather than dynamic fetching.

### Suggested Config Shape

- `title`
- `subtitle`
- `embedSrc`
- `embedTitle`
- `controlItems`
- `labels`

This data can live inline first, then be extracted into `src/types/` and a constants file if needed during implementation.

## Responsive Behavior

### Desktop

- The embedded game is the primary focal point
- Preserve a wide aspect close to the source page
- Keep the large rounded frame and shadow

### Tablet

- Reduce outer spacing
- Preserve centered presentation
- Keep controls readable below the game shell

### Mobile

- Maintain layout integrity even if the embedded play area is less ideal than desktop
- Prefer a constrained width with proportionally scaled height
- Avoid horizontal page breakage

The design goal for mobile is graceful degradation, not pixel-perfect parity with the desktop-first source.

## Error Handling

### Embed Fails to Load

- Show a clear error state inside the game shell
- Explain that the embedded game is unavailable
- Offer a direct link to open the game in a new tab

### Fullscreen Fails

- Suppress hard crashes or visible exceptions
- Leave the user in the normal embedded mode

### Slow Loading

- Show an intentional loading state rather than a blank box
- Keep the shell height stable to prevent layout shift

## Testing Strategy

### Functional Checks

- Page renders the hero, shell, embed, button, and controls section
- Embedded game appears and can receive interaction
- Fullscreen action works when the browser allows it
- Fallback UI appears if the embed cannot be loaded

### Build Checks

- `npm run typecheck`
- `npm run build`

### Visual Checks

- Compare the cloned shell against the source page's game area
- Validate title hierarchy, spacing, shell radius, background color, and shadow
- Confirm the game area remains centered and stable across desktop and mobile widths

## Risks And Trade-Offs

### External Dependency Risk

The embedded game source may later change, rate-limit, block framing, or add restrictions via CSP or `X-Frame-Options`. If that happens, the first-version experience will degrade until the project moves to a more self-contained hosting strategy.

### Fidelity Trade-Off

This version clones the game-area experience faithfully enough for users while intentionally avoiding the much larger task of rebuilding or self-hosting the entire game runtime.

## Future Upgrade Path

If the first version is successful, the next logical upgrades are:

- Expand compact controls into full explanatory sections
- Replace the external embed with a locally hosted playable build
- Add more source-page details around the shell once the core game experience is stable

## Success Criteria

The work is successful when:

- The page presents a visually close clone of the original game area
- Users can actually play Space Cadet from within the cloned page
- The experience compiles cleanly in the existing Next.js project
- The implementation remains modular enough to upgrade later

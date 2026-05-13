# Space Cadet Minimal Playable Loop Design

## Goal

Build the next stage of the local Space Cadet game core: a minimal playable loop with real physics stepping, keyboard input, ball launch, flipper control, drain handling, and basic geometric rendering.

This stage prioritizes a working gameplay loop over visual fidelity. The game should be playable in a simple form, even if the table is rendered as circles, lines, and rectangles.

## Scope

### In Scope

- Fixed-step runtime loop driven by the local `GameRuntimeStore`.
- `PinballEngine` ownership of the active `PhysicsWorld`, table instance, ball body, flippers, plunger state, and gameplay snapshot.
- Keyboard input wiring for:
  - `F2`: start game.
  - `Space`: pull and release plunger.
  - `Z`: left flipper press and release.
  - `/`: right flipper press and release.
- Minimal Matter.js bodies:
  - One dynamic ball.
  - Static table floor, side walls, top wall, and simple lane walls.
  - Two controllable flipper bodies.
  - A plunger lane and launch impulse.
  - A drain zone that detects ball loss.
- Basic geometric rendering in `PinballLocalCanvas`:
  - Ball as a circle.
  - Flippers and boundaries as simple shapes.
  - Plunger charge indicator.
  - Current phase, score, ball number, and remaining balls.
- Tests for engine stepping, input dispatch, plunger release, flipper control, drain transition, and page/runtime integration.

### Out of Scope

- Original Space Cadet art, lighting, animations, sound, or score display styling.
- Full table recreation, mission rules, ramps, multiball, skill shots, bonus systems, or side areas.
- Advanced collision scoring beyond the minimal objects needed to prove the loop.
- Touch controls and gamepad input.

## User Experience

The user opens the existing page and sees the local game runtime instead of the old iframe.

On desktop:

- The shell shows a basic top-down table.
- Pressing `F2` starts a game and moves the state to a serving state.
- Holding `Space` charges the plunger.
- Releasing `Space` launches the ball into the table.
- Pressing `Z` and `/` moves the left and right flippers.
- If the ball enters the drain zone, the game consumes a ball and either returns to serving or ends the game after the final ball.

On mobile:

- The existing `Best on Desktop` fallback remains the default.
- `Try Anyway` can still mount the same runtime, but this stage does not add mobile controls.

## Architecture

### Runtime Store

`GameRuntimeStore` remains the React-facing external store. It owns lifecycle calls and forwards input to the engine.

Changes:

- `start()` creates and starts a requestAnimationFrame loop.
- `dispose()` cancels the loop and releases listeners owned by the store.
- `dispatch(action)` forwards semantic actions to `PinballEngine`.
- `getSnapshot()` returns the latest render snapshot, not only gameplay state.

The store remains the boundary between React and the game core. React should not mutate Matter bodies directly.

### Pinball Engine

`PinballEngine` becomes the owner of the active game simulation.

Responsibilities:

- Hold the current `GameStateSnapshot`.
- Hold a `PhysicsWorld` created from `createSpaceCadetMainTable()` and `engineDefaults`.
- Build the table through `buildTable()`.
- Spawn one ball body when a game enters serving.
- Step Matter.js at `engineDefaults.fixedDeltaMs`.
- Apply flipper and plunger controls from semantic actions.
- Detect drain conditions and dispatch `ball-drained`.
- Expose a defensive render snapshot.

The engine should use fixed-step updates. The store may run on requestAnimationFrame, but the engine should consume elapsed time in fixed increments so physics behavior remains stable.

### Physics And Actors

The existing actor layer should be extended without making React depend on it directly.

- `BallActor` reads position and velocity from a Matter body and produces a snapshot.
- `FlipperActor` keeps its `side` semantic field and controls a Matter body through a simple target-angle model or minimal direct rotation.
- `PlungerActor` keeps charge and release semantics, returning a structured release result.
- `ZoneActor` represents drain detection and future trigger zones.

For this stage, flippers can be a simple kinematic approximation as long as they visibly move and can impart force to the ball. The design does not require perfect pinball-grade hinge physics yet.

### Table Factory

`buildTable()` should create enough Matter bodies to make the loop playable:

- Outer table walls.
- A floor or bottom boundary with a center drain gap.
- Plunger lane walls.
- Basic flipper bodies.
- Optional bumper circles if they help verify collision, but scoring bumper behavior is not required for this stage.

`BodyRegistry` remains the lookup layer. It should register bodies by semantic ids and avoid exposing Matter internals to React.

### Rendering

`PinballLocalCanvas` should switch from static text to a basic canvas or SVG-based renderer. Canvas is preferred for the runtime path because it maps naturally to frequent physics snapshots.

Rendering inputs:

- Table size.
- Ball position and radius.
- Flipper transforms.
- Static geometry.
- Plunger charge.
- Gameplay state fields.

Rendering constraints:

- Keep drawing code in the render layer.
- Do not put gameplay rules or collision logic into React.
- Scale table coordinates to the available shell size.

## Data Flow

1. Browser keyboard events are normalized to existing `GameAction` values.
2. `GameRuntimeStore.dispatch()` forwards actions to `PinballEngine`.
3. `PinballEngine` updates gameplay state or actor controls.
4. `GameRuntimeStore.start()` drives requestAnimationFrame and calls engine fixed-step updates.
5. Engine steps Matter.js, applies controls, detects drain state, and updates snapshots.
6. Store notifies subscribers.
7. `PinballLocalCanvas` redraws using the latest render snapshot.

## State Flow

The minimal supported lifecycle is:

```text
ready -> serving -> playing -> ball-drained -> serving
ready -> serving -> playing -> ball-drained -> game-over
playing -> paused -> playing
```

Rules:

- `startGame` only starts from `ready` or `game-over`.
- `plungerRelease` launches the ball only while serving and after a ball exists.
- `ball-drained` is ignored unless the game is currently playing.
- Drain handling consumes exactly one ball.
- After the final ball drains, phase becomes `game-over`.

## Testing Strategy

Tests should continue to follow TDD.

### Core Tests

- Engine starts with a table and stable initial snapshot.
- `startGame` spawns a ball and enters serving.
- `plungerPullStart` / `plungerRelease` changes ball velocity and enters playing.
- Left and right flipper actions change flipper snapshots.
- Fixed-step updates advance the ball position.
- A ball entering the drain zone triggers ball drain state.
- Final drain transitions to `game-over`.

### Store Tests

- `start()` is idempotent.
- `dispose()` cancels further ticks and notifications.
- Dispatching semantic actions publishes a new snapshot.
- The store does not notify after disposal.

### Component Tests

- `PinballLocalCanvas` renders a canvas/runtime surface.
- Desktop shell mounts one runtime instance.
- Keyboard events dispatch the expected semantic actions.
- Existing mobile fallback behavior remains unchanged.

### Verification

The stage is complete only when:

- Game-core focused tests pass.
- `npm run check` passes.
- Manual desktop smoke test confirms `F2`, `Space`, `Z`, and `/` affect the visible runtime.

## Acceptance Criteria

- The page no longer depends on iframe gameplay.
- The local runtime visibly updates over time after starting.
- The player can launch a ball with `Space`.
- The player can move both flippers with `Z` and `/`.
- The ball can collide with table geometry and drain.
- Draining advances ball state and can eventually reach game over.
- The rendering remains basic but legible.
- The implementation keeps React as a mounting/rendering layer and preserves game rules inside `src/game`.

## Risks And Mitigations

- **Risk: Flipper physics becomes too complex.**
  - Mitigation: use a simple kinematic or impulse approximation for this stage.
- **Risk: Rendering and simulation become coupled.**
  - Mitigation: render only from snapshots; keep Matter bodies inside game core.
- **Risk: Runtime loop creates duplicate instances.**
  - Mitigation: keep the existing single-runtime shell tests and extend store lifecycle tests.
- **Risk: Physics tuning slows progress.**
  - Mitigation: accept rough tuning as long as launch, collision, and drain are observable.

## Non-Goals For This Stage

- Pixel-perfect Space Cadet visuals.
- Accurate arcade-grade flipper simulation.
- Complete scoring economy.
- Complete table layout.
- Audio and effects.
- Mobile play controls.

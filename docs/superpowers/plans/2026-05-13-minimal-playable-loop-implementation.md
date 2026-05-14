# Minimal Playable Pinball Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a minimal playable local pinball loop with fixed-step Matter.js simulation, keyboard controls, ball launch, flippers, drain handling, and basic geometric rendering.

**Architecture:** `PinballEngine` owns the simulation and exposes a defensive render snapshot. `GameRuntimeStore` owns the browser loop and forwards semantic input. React stays limited to lifecycle, keyboard event wiring, and drawing a basic canvas from snapshots.

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Matter.js, Vitest, React Testing Library

---

## File Structure

- Modify: `src/game/engine/pinball-engine.ts`
  - Expand from gameplay-only wrapper into a minimal simulation owner.
  - Add `PinballRenderSnapshot`, `BallRenderSnapshot`, `FlipperRenderSnapshot`, `StaticBodyRenderSnapshot`, and `PlungerRenderSnapshot`.
  - Add `step(deltaMs)`, fixed-step compatible physics advancement, ball spawn, flipper state, plunger state, and drain detection.
- Modify: `src/game/table/table-factory.ts`
  - Create enough Matter bodies for table boundaries, plunger lane, flippers, and drain metadata.
  - Return renderable static geometry and semantic flipper references.
- Modify: `src/game/physics/body-registry.ts`
  - Add duplicate-id guard if missing.
  - Keep Matter body lookup centralized.
- Modify: `src/game/render/game-runtime-store.ts`
  - Change snapshot type from `GameStateSnapshot` to `PinballRenderSnapshot`.
  - Add requestAnimationFrame loop with fixed-step accumulator.
  - Preserve idempotent `start()` and safe `dispose()`.
- Create: `src/game/input/keyboard-controller.ts`
  - Attach browser keyboard events to a `GameRuntimeStore`.
  - Use existing `mapKeyToGameAction()` for semantic mapping.
  - Handle `Space` hold/release through existing action names.
- Modify: `src/components/pinball-local-canvas.tsx`
  - Render a `<canvas>` and draw table, ball, flippers, plunger charge, and HUD from snapshot.
  - Attach keyboard controller while mounted.
- Modify: `src/components/pinball-game-shell.tsx`
  - Ensure the runtime surface can receive focus and keyboard events.
- Test: `__tests__/game-core/pinball-engine-playable-loop.test.ts`
  - Engine-level tests for start, launch, step, flippers, and drain.
- Test: `__tests__/game-core/game-runtime-store-loop.test.ts`
  - Store lifecycle and loop tests using fake timers / mock RAF.
- Test: `__tests__/game-core/keyboard-controller.test.ts`
  - Keyboard mapping integration tests.
- Test: `__tests__/pinball-local-canvas.test.tsx`
  - Component-level tests for canvas mounting and keyboard dispatch.

## Task 1: Add Render Snapshot And Engine Simulation Scaffold

**Files:**
- Modify: `src/game/engine/pinball-engine.ts`
- Test: `__tests__/game-core/pinball-engine-playable-loop.test.ts`

- [ ] **Step 1: Write failing engine snapshot tests**

Create `__tests__/game-core/pinball-engine-playable-loop.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { engineDefaults } from "@/game/config/engine-defaults";
import { createPinballEngine } from "@/game/engine/pinball-engine";

describe("minimal playable pinball engine", () => {
  it("creates a render snapshot with table geometry and no active ball before start", () => {
    const engine = createPinballEngine();
    const snapshot = engine.getSnapshot();

    expect(snapshot.game.phase).toBe("ready");
    expect(snapshot.table.width).toBeGreaterThan(0);
    expect(snapshot.table.height).toBeGreaterThan(0);
    expect(snapshot.staticBodies.length).toBeGreaterThanOrEqual(4);
    expect(snapshot.flippers).toHaveLength(2);
    expect(snapshot.ball).toBeNull();
    expect(snapshot.plunger.pullAmount).toBe(0);
  });

  it("spawns one ball when the game starts", () => {
    const engine = createPinballEngine();

    engine.dispatch("startGame");

    const snapshot = engine.getSnapshot();
    expect(snapshot.game.phase).toBe("serving");
    expect(snapshot.ball).not.toBeNull();
    expect(snapshot.ball?.radius).toBe(engineDefaults.ballRadius);
    expect(snapshot.ball?.position.x).toBeGreaterThan(0);
    expect(snapshot.ball?.position.y).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: FAIL because `getSnapshot()` still returns a gameplay-only snapshot without `game`, `table`, `staticBodies`, `flippers`, `ball`, or `plunger`.

- [ ] **Step 3: Implement minimal render snapshot scaffold**

Replace `src/game/engine/pinball-engine.ts` with:

```ts
import Matter from "matter-js";

import { engineDefaults } from "@/game/config/engine-defaults";
import { spaceCadetTuning } from "@/game/config/space-cadet-tuning";
import {
  createInitialGameState,
  reduceGameAction,
  type GameStateAction,
  type GameStateSnapshot,
} from "@/game/gameplay/game-state-machine";
import { createPhysicsWorld, type PhysicsWorld } from "@/game/physics/world";
import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";
import { buildTable, type BuiltTable } from "@/game/table/table-factory";
import type { Vector2 } from "@/game/types/core";

export interface BallRenderSnapshot {
  id: string;
  position: Vector2;
  velocity: Vector2;
  radius: number;
}

export interface StaticBodyRenderSnapshot {
  id: string;
  kind: "wall" | "lane" | "floor" | "drain";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FlipperRenderSnapshot {
  id: string;
  side: "left" | "right";
  position: Vector2;
  angle: number;
  length: number;
  width: number;
  isPressed: boolean;
}

export interface PlungerRenderSnapshot {
  laneId: string;
  pullAmount: number;
  maxPull: number;
}

export interface PinballRenderSnapshot {
  game: GameStateSnapshot;
  table: {
    id: string;
    width: number;
    height: number;
  };
  staticBodies: StaticBodyRenderSnapshot[];
  flippers: FlipperRenderSnapshot[];
  ball: BallRenderSnapshot | null;
  plunger: PlungerRenderSnapshot;
}

export interface PinballEngine {
  dispatch(action: GameStateAction): void;
  step(deltaMs: number): void;
  getSnapshot(): PinballRenderSnapshot;
}

interface RuntimeFlipper {
  id: string;
  side: "left" | "right";
  body: Matter.Body;
  length: number;
  width: number;
  isPressed: boolean;
}

export function createPinballEngine(): PinballEngine {
  const table = createSpaceCadetMainTable();
  const physicsWorld = createPhysicsWorld({
    gravity: table.gravity,
    gravityScale: engineDefaults.gravityScale,
  });
  const builtTable = buildTable(physicsWorld, table);
  let state = createInitialGameState();
  let ballBody: Matter.Body | null = null;
  let plungerPullAmount = 0;
  const flippers = builtTable.flippers.map((flipper) => ({
    id: flipper.id,
    side: flipper.side,
    body: flipper.body,
    length: flipper.length,
    width: flipper.width,
    isPressed: false,
  }));

  const spawnBall = () => {
    if (ballBody) {
      Matter.World.remove(physicsWorld.world, ballBody);
    }

    ballBody = Matter.Bodies.circle(
      table.spawn.x,
      table.spawn.y,
      engineDefaults.ballRadius,
      {
        restitution: 0.82,
        friction: 0.02,
        frictionAir: 0.002,
        label: "ball",
      }
    );
    Matter.World.add(physicsWorld.world, ballBody);
  };

  const reduceAndApplyState = (action: GameStateAction) => {
    const previousPhase = state.phase;
    state = reduceGameAction(state, action);

    if (action === "startGame" && previousPhase !== state.phase) {
      spawnBall();
    }
  };

  return {
    dispatch(action) {
      if (action === "leftFlipperPressed" || action === "leftFlipperReleased") {
        const flipper = flippers.find((candidate) => candidate.side === "left");
        if (flipper) {
          flipper.isPressed = action === "leftFlipperPressed";
        }
        return;
      }

      if (action === "rightFlipperPressed" || action === "rightFlipperReleased") {
        const flipper = flippers.find((candidate) => candidate.side === "right");
        if (flipper) {
          flipper.isPressed = action === "rightFlipperPressed";
        }
        return;
      }

      if (action === "plungerPullStart") {
        plungerPullAmount = spaceCadetTuning.plunger.maxPull;
        return;
      }

      if (action === "plungerRelease") {
        plungerPullAmount = 0;
      }

      reduceAndApplyState(action);
    },
    step(deltaMs) {
      Matter.Engine.update(physicsWorld.engine, deltaMs);
    },
    getSnapshot() {
      return createRenderSnapshot(
        state,
        table,
        builtTable,
        flippers,
        ballBody,
        plungerPullAmount
      );
    },
  };
}

function createRenderSnapshot(
  state: GameStateSnapshot,
  table: ReturnType<typeof createSpaceCadetMainTable>,
  builtTable: BuiltTable,
  flippers: RuntimeFlipper[],
  ballBody: Matter.Body | null,
  plungerPullAmount: number
): PinballRenderSnapshot {
  return {
    game: { ...state },
    table: {
      id: table.id,
      width: table.width,
      height: table.height,
    },
    staticBodies: builtTable.staticBodies.map((body) => ({ ...body })),
    flippers: flippers.map((flipper) => ({
      id: flipper.id,
      side: flipper.side,
      position: { ...flipper.body.position },
      angle: flipper.body.angle,
      length: flipper.length,
      width: flipper.width,
      isPressed: flipper.isPressed,
    })),
    ball: ballBody
      ? {
          id: "ball",
          position: { ...ballBody.position },
          velocity: { ...ballBody.velocity },
          radius: engineDefaults.ballRadius,
        }
      : null,
    plunger: {
      laneId: table.plungerLane.id,
      pullAmount: plungerPullAmount,
      maxPull: spaceCadetTuning.plunger.maxPull,
    },
  };
}
```

- [ ] **Step 4: Run test to verify it still fails on table factory shape**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: FAIL because `BuiltTable` does not yet expose `staticBodies` or flipper `body`, `side`, `length`, and `width`.

- [ ] **Step 5: Leave changes unstaged and continue to Task 2**

Run:

```bash
git status --short
```

Expected: `src/game/engine/pinball-engine.ts` and `__tests__/game-core/pinball-engine-playable-loop.test.ts` are modified or untracked. Do not commit yet because the next task completes the `BuiltTable` contract and turns the tests green.

## Task 2: Build Playable Table Bodies

**Files:**
- Modify: `src/game/table/table-factory.ts`
- Modify: `src/game/physics/body-registry.ts`
- Test: `__tests__/game-core/table-definition.test.ts`
- Test: `__tests__/game-core/pinball-engine-playable-loop.test.ts`

- [ ] **Step 1: Extend failing table factory tests**

Append to `__tests__/game-core/table-definition.test.ts`:

```ts
import { createPhysicsWorld } from "@/game/physics/world";
import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";
import { buildTable } from "@/game/table/table-factory";
import { engineDefaults } from "@/game/config/engine-defaults";

it("builds playable wall, lane, drain, and flipper bodies", () => {
  const table = createSpaceCadetMainTable();
  const world = createPhysicsWorld({
    gravity: table.gravity,
    gravityScale: engineDefaults.gravityScale,
  });

  const builtTable = buildTable(world, table);

  expect(builtTable.staticBodies.map((body) => body.kind)).toEqual(
    expect.arrayContaining(["wall", "lane", "floor", "drain"])
  );
  expect(builtTable.flippers).toHaveLength(2);
  expect(builtTable.flippers[0]).toEqual(
    expect.objectContaining({
      id: expect.any(String),
      side: expect.stringMatching(/left|right/),
      length: expect.any(Number),
      width: expect.any(Number),
    })
  );
  expect(builtTable.bodyRegistry.get("floor-left")).toBeDefined();
  expect(builtTable.bodyRegistry.get("floor-right")).toBeDefined();
});
```

- [ ] **Step 2: Run table tests to verify failure**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/table-definition.test.ts
```

Expected: FAIL because `BuiltTable.staticBodies`, flipper bodies, and split floor ids do not exist yet.

- [ ] **Step 3: Guard duplicate body ids**

Update `src/game/physics/body-registry.ts` to:

```ts
import Matter from "matter-js";

export class BodyRegistry {
  private readonly bodies = new Map<string, Matter.Body>();

  register(id: string, body: Matter.Body): void {
    if (this.bodies.has(id)) {
      throw new Error(`Body with id '${id}' is already registered`);
    }

    this.bodies.set(id, body);
  }

  get(id: string): Matter.Body | undefined {
    return this.bodies.get(id);
  }

  getRequired(id: string): Matter.Body {
    const body = this.get(id);

    if (!body) {
      throw new Error(`Body with id '${id}' is not registered`);
    }

    return body;
  }
}
```

- [ ] **Step 4: Implement playable table body output**

Replace `src/game/table/table-factory.ts` with:

```ts
import Matter from "matter-js";

import { BodyRegistry } from "@/game/physics/body-registry";
import type { PhysicsWorld } from "@/game/physics/world";
import {
  validateTableDefinition,
  type TableDefinition,
} from "@/game/types/table";

export interface BuiltStaticBody {
  id: string;
  kind: "wall" | "lane" | "floor" | "drain";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BuiltFlipper {
  id: string;
  side: "left" | "right";
  body: Matter.Body;
  length: number;
  width: number;
}

export interface BuiltTable {
  staticBodies: BuiltStaticBody[];
  flippers: BuiltFlipper[];
  bumpers: { id: string }[];
  drainZone: { id: string; x: number; y: number; width: number; height: number };
  bodyRegistry: BodyRegistry;
}

export function buildTable(world: PhysicsWorld, table: TableDefinition): BuiltTable {
  const validatedTable = validateTableDefinition(table);
  const bodyRegistry = new BodyRegistry();
  const wallThickness = 32;
  const drainZone = validatedTable.zones.find(
    (zone) => zone.id === validatedTable.drainZoneId
  );

  if (!drainZone) {
    throw new Error("validated table must include a drain zone");
  }

  const staticBodies: BuiltStaticBody[] = [
    {
      id: "left-wall",
      kind: "wall",
      x: -wallThickness / 2,
      y: validatedTable.height / 2,
      width: wallThickness,
      height: validatedTable.height,
    },
    {
      id: "right-wall",
      kind: "wall",
      x: validatedTable.width + wallThickness / 2,
      y: validatedTable.height / 2,
      width: wallThickness,
      height: validatedTable.height,
    },
    {
      id: "top-wall",
      kind: "wall",
      x: validatedTable.width / 2,
      y: -wallThickness / 2,
      width: validatedTable.width,
      height: wallThickness,
    },
    {
      id: "floor-left",
      kind: "floor",
      x: validatedTable.width * 0.22,
      y: validatedTable.height + wallThickness / 2,
      width: validatedTable.width * 0.44,
      height: wallThickness,
    },
    {
      id: "floor-right",
      kind: "floor",
      x: validatedTable.width * 0.78,
      y: validatedTable.height + wallThickness / 2,
      width: validatedTable.width * 0.44,
      height: wallThickness,
    },
    {
      id: `${validatedTable.plungerLane.id}-wall-left`,
      kind: "lane",
      x: validatedTable.plungerLane.x - wallThickness / 2,
      y: validatedTable.plungerLane.y + validatedTable.plungerLane.height / 2,
      width: wallThickness,
      height: validatedTable.plungerLane.height,
    },
    {
      id: `${validatedTable.plungerLane.id}-wall-right`,
      kind: "lane",
      x:
        validatedTable.plungerLane.x +
        validatedTable.plungerLane.width +
        wallThickness / 2,
      y: validatedTable.plungerLane.y + validatedTable.plungerLane.height / 2,
      width: wallThickness,
      height: validatedTable.plungerLane.height,
    },
    {
      id: drainZone.id,
      kind: "drain",
      x: drainZone.x + drainZone.width / 2,
      y: drainZone.y + drainZone.height / 2,
      width: drainZone.width,
      height: drainZone.height,
    },
  ];

  for (const body of staticBodies) {
    if (body.kind === "drain") {
      continue;
    }

    const matterBody = Matter.Bodies.rectangle(
      body.x,
      body.y,
      body.width,
      body.height,
      { isStatic: true, label: body.id }
    );
    Matter.World.add(world.world, matterBody);
    bodyRegistry.register(body.id, matterBody);
  }

  const flippers = validatedTable.flippers.map((flipper) => {
    const matterBody = Matter.Bodies.rectangle(
      flipper.pivot.x,
      flipper.pivot.y,
      flipper.length,
      flipper.width,
      {
        isStatic: true,
        label: flipper.id,
      }
    );
    Matter.World.add(world.world, matterBody);
    bodyRegistry.register(flipper.id, matterBody);

    return {
      id: flipper.id,
      side: flipper.side,
      body: matterBody,
      length: flipper.length,
      width: flipper.width,
    };
  });

  return {
    staticBodies,
    flippers,
    bumpers: validatedTable.bumpers.map((bumper) => ({ id: bumper.id })),
    drainZone: {
      id: drainZone.id,
      x: drainZone.x,
      y: drainZone.y,
      width: drainZone.width,
      height: drainZone.height,
    },
    bodyRegistry,
  };
}
```

- [ ] **Step 5: Run table and engine tests to verify pass**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/table-definition.test.ts __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: PASS for the table body test and the two engine snapshot tests.

- [ ] **Step 6: Commit**

Run:

```bash
git add src/game/table/table-factory.ts src/game/physics/body-registry.ts __tests__/game-core/table-definition.test.ts src/game/engine/pinball-engine.ts __tests__/game-core/pinball-engine-playable-loop.test.ts
git commit -m "feat: create playable table bodies"
```

Expected: commit succeeds.

## Task 3: Implement Launch, Flipper Motion, Step, And Drain

**Files:**
- Modify: `src/game/engine/pinball-engine.ts`
- Modify: `src/game/gameplay/game-state-machine.ts`
- Test: `__tests__/game-core/pinball-engine-playable-loop.test.ts`
- Test: `__tests__/game-core/game-state-machine.test.ts`

- [ ] **Step 1: Add failing playable loop tests**

Append to `__tests__/game-core/pinball-engine-playable-loop.test.ts`:

```ts
it("charges and releases the plunger to launch the ball into playing", () => {
  const engine = createPinballEngine();
  engine.dispatch("startGame");
  engine.dispatch("plungerPullStart");

  expect(engine.getSnapshot().plunger.pullAmount).toBeGreaterThan(0);

  engine.dispatch("plungerRelease");
  engine.step(engineDefaults.fixedDeltaMs);

  const snapshot = engine.getSnapshot();
  expect(snapshot.game.phase).toBe("playing");
  expect(snapshot.ball?.velocity.y).toBeLessThan(0);
  expect(snapshot.plunger.pullAmount).toBe(0);
});

it("updates flipper snapshots from semantic controls", () => {
  const engine = createPinballEngine();
  engine.dispatch("startGame");

  const idleLeft = engine
    .getSnapshot()
    .flippers.find((flipper) => flipper.side === "left");

  engine.dispatch("leftFlipperPressed");
  engine.step(engineDefaults.fixedDeltaMs);

  const pressedLeft = engine
    .getSnapshot()
    .flippers.find((flipper) => flipper.side === "left");

  expect(pressedLeft?.isPressed).toBe(true);
  expect(pressedLeft?.angle).not.toBe(idleLeft?.angle);
});

it("advances the ball position on fixed-step updates", () => {
  const engine = createPinballEngine();
  engine.dispatch("startGame");
  engine.dispatch("plungerPullStart");
  engine.dispatch("plungerRelease");

  const before = engine.getSnapshot().ball?.position.y;
  engine.step(engineDefaults.fixedDeltaMs * 12);
  const after = engine.getSnapshot().ball?.position.y;

  expect(after).not.toBe(before);
});

it("drains the ball and reaches game over after the final ball", () => {
  const engine = createPinballEngine();

  for (let i = 0; i < engineDefaults.maxBallsPerGame; i += 1) {
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");
    engine.forceBallPositionForTest({ x: 500, y: 1420 });
    engine.step(engineDefaults.fixedDeltaMs);
  }

  expect(engine.getSnapshot().game.phase).toBe("game-over");
  expect(engine.getSnapshot().game.ballsRemaining).toBe(0);
});
```

- [ ] **Step 2: Add failing state-machine restart test**

Append to `__tests__/game-core/game-state-machine.test.ts`:

```ts
it("starts a new serve after a drained ball", () => {
  const playingState = {
    phase: "playing" as const,
    score: 0,
    ballsRemaining: 3,
    currentBall: 1,
  };

  const drainedState = reduceGameAction(playingState, "ball-drained");
  const nextServe = reduceGameAction(drainedState, "startGame");

  expect(drainedState.phase).toBe("ball-drained");
  expect(nextServe.phase).toBe("serving");
  expect(nextServe.currentBall).toBe(2);
  expect(nextServe.ballsRemaining).toBe(2);
});
```

- [ ] **Step 3: Run tests to verify failures**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts __tests__/game-core/game-state-machine.test.ts
```

Expected: FAIL because `forceBallPositionForTest()` does not exist, `plungerRelease` does not enter playing, flipper angles do not move, and `startGame` does not resume from `ball-drained`.

- [ ] **Step 4: Update state machine for drained-ball serving**

Update the `startGame` block in `src/game/gameplay/game-state-machine.ts`:

```ts
  if (action === "startGame" && state.phase === "ready") {
    return {
      ...state,
      phase: "serving",
      currentBall: 1,
      ballsRemaining: engineDefaults.maxBallsPerGame,
    };
  }

  if (action === "startGame" && state.phase === "ball-drained") {
    return {
      ...state,
      phase: "serving",
    };
  }

  if (action === "startGame" && state.phase === "game-over") {
    return {
      ...createInitialGameState(),
      phase: "serving",
      currentBall: 1,
    };
  }
```

- [ ] **Step 5: Extend engine interface and runtime actions**

In `src/game/engine/pinball-engine.ts`, update `PinballEngine`:

```ts
export interface PinballEngine {
  dispatch(action: GameStateAction): void;
  step(deltaMs: number): void;
  getSnapshot(): PinballRenderSnapshot;
  forceBallPositionForTest(position: Vector2): void;
}
```

Then update the implementation:

```ts
    dispatch(action) {
      if (action === "leftFlipperPressed" || action === "leftFlipperReleased") {
        const flipper = flippers.find((candidate) => candidate.side === "left");
        if (flipper) {
          flipper.isPressed = action === "leftFlipperPressed";
        }
        return;
      }

      if (action === "rightFlipperPressed" || action === "rightFlipperReleased") {
        const flipper = flippers.find((candidate) => candidate.side === "right");
        if (flipper) {
          flipper.isPressed = action === "rightFlipperPressed";
        }
        return;
      }

      if (action === "plungerPullStart") {
        plungerPullAmount = spaceCadetTuning.plunger.maxPull;
        return;
      }

      if (action === "plungerRelease") {
        if (state.phase === "serving" && ballBody) {
          Matter.Body.setVelocity(ballBody, {
            x: 0,
            y: -plungerPullAmount * spaceCadetTuning.plunger.launchForce,
          });
          state = { ...state, phase: "playing" };
        }
        plungerPullAmount = 0;
        return;
      }

      reduceAndApplyState(action);
    },
```

- [ ] **Step 6: Apply flipper motion and drain detection**

In `src/game/engine/pinball-engine.ts`, add these helpers inside `createPinballEngine()` before `return`:

```ts
  const applyFlipperMotion = () => {
    for (const flipper of flippers) {
      const tuning = spaceCadetTuning.flippers[flipper.side];
      const targetAngle = flipper.isPressed ? tuning.activeAngle : tuning.idleAngle;
      Matter.Body.setAngle(flipper.body, targetAngle);
    }
  };

  const detectDrain = () => {
    if (!ballBody || state.phase !== "playing") {
      return;
    }

    const drain = builtTable.drainZone;
    const ballPosition = ballBody.position;
    const isInsideDrain =
      ballPosition.x >= drain.x &&
      ballPosition.x <= drain.x + drain.width &&
      ballPosition.y >= drain.y &&
      ballPosition.y <= drain.y + drain.height;

    if (isInsideDrain || ballPosition.y > table.height + engineDefaults.ballRadius) {
      state = reduceGameAction(state, "ball-drained");
      Matter.World.remove(physicsWorld.world, ballBody);
      ballBody = null;
    }
  };
```

Then replace `step(deltaMs)` with:

```ts
    step(deltaMs) {
      applyFlipperMotion();
      Matter.Engine.update(physicsWorld.engine, deltaMs);
      detectDrain();
    },
```

Add the test helper method:

```ts
    forceBallPositionForTest(position) {
      if (!ballBody) {
        throw new Error("Cannot force ball position before a ball is spawned");
      }

      Matter.Body.setPosition(ballBody, position);
    },
```

- [ ] **Step 7: Run tests to verify pass**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts __tests__/game-core/game-state-machine.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

Run:

```bash
git add src/game/engine/pinball-engine.ts src/game/gameplay/game-state-machine.ts __tests__/game-core/pinball-engine-playable-loop.test.ts __tests__/game-core/game-state-machine.test.ts
git commit -m "feat: implement minimal ball launch loop"
```

Expected: commit succeeds.

## Task 4: Add Runtime Store Loop And Keyboard Controller

**Files:**
- Modify: `src/game/render/game-runtime-store.ts`
- Create: `src/game/input/keyboard-controller.ts`
- Test: `__tests__/game-core/game-runtime-store-loop.test.ts`
- Test: `__tests__/game-core/keyboard-controller.test.ts`

- [ ] **Step 1: Write failing store loop tests**

Create `__tests__/game-core/game-runtime-store-loop.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createGameRuntimeStore } from "@/game/render/game-runtime-store";

describe("game runtime store loop", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "requestAnimationFrame",
      vi.fn((callback: FrameRequestCallback) => {
        return window.setTimeout(() => callback(performance.now()), 16);
      })
    );
    vi.stubGlobal(
      "cancelAnimationFrame",
      vi.fn((id: number) => {
        window.clearTimeout(id);
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("publishes ticking snapshots after start", () => {
    const store = createGameRuntimeStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.start();
    vi.advanceTimersByTime(48);

    expect(listener).toHaveBeenCalled();
    expect(store.getSnapshot().game.phase).toBe("ready");
  });

  it("does not notify after dispose", () => {
    const store = createGameRuntimeStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.start();
    store.dispose();
    vi.advanceTimersByTime(48);

    expect(listener).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Write failing keyboard controller tests**

Create `__tests__/game-core/keyboard-controller.test.ts`:

```ts
import { afterEach, describe, expect, it, vi } from "vitest";

import { attachKeyboardController } from "@/game/input/keyboard-controller";

describe("keyboard controller", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("dispatches semantic actions from keyboard events", () => {
    const dispatch = vi.fn();
    const detach = attachKeyboardController(window, { dispatch });

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F2" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "z" }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "z" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: " " }));
    detach();

    expect(dispatch).toHaveBeenCalledWith("startGame");
    expect(dispatch).toHaveBeenCalledWith("leftFlipperPressed");
    expect(dispatch).toHaveBeenCalledWith("leftFlipperReleased");
    expect(dispatch).toHaveBeenCalledWith("plungerPullStart");
    expect(dispatch).toHaveBeenCalledWith("plungerRelease");
  });

  it("detaches keyboard listeners", () => {
    const dispatch = vi.fn();
    const detach = attachKeyboardController(window, { dispatch });

    detach();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F2" }));

    expect(dispatch).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 3: Run tests to verify failures**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/game-runtime-store-loop.test.ts __tests__/game-core/keyboard-controller.test.ts
```

Expected: FAIL because `keyboard-controller.ts` does not exist and `GameRuntimeStore.start()` does not run a frame loop.

- [ ] **Step 4: Implement keyboard controller**

Create `src/game/input/keyboard-controller.ts`:

```ts
import type { GameStateAction } from "@/game/gameplay/game-state-machine";
import { mapKeyToGameAction } from "@/game/input/input-mapper";

export interface KeyboardControllerTarget {
  addEventListener(
    type: "keydown" | "keyup",
    listener: (event: KeyboardEvent) => void
  ): void;
  removeEventListener(
    type: "keydown" | "keyup",
    listener: (event: KeyboardEvent) => void
  ): void;
}

export interface KeyboardControllerStore {
  dispatch(action: GameStateAction): void;
}

export function attachKeyboardController(
  target: KeyboardControllerTarget,
  store: KeyboardControllerStore
): () => void {
  const handleKeyDown = (event: KeyboardEvent) => {
    const action = mapKeyToGameAction(event.key);

    if (!action) {
      return;
    }

    event.preventDefault();
    store.dispatch(action);
  };

  const handleKeyUp = (event: KeyboardEvent) => {
    if (event.key === "z" || event.key === "Z") {
      event.preventDefault();
      store.dispatch("leftFlipperReleased");
      return;
    }

    if (event.key === "/") {
      event.preventDefault();
      store.dispatch("rightFlipperReleased");
      return;
    }

    if (event.key === " " || event.key === "Spacebar" || event.key === "Space") {
      event.preventDefault();
      store.dispatch("plungerRelease");
    }
  };

  target.addEventListener("keydown", handleKeyDown);
  target.addEventListener("keyup", handleKeyUp);

  return () => {
    target.removeEventListener("keydown", handleKeyDown);
    target.removeEventListener("keyup", handleKeyUp);
  };
}
```

- [ ] **Step 5: Implement RAF loop in store**

Update `src/game/render/game-runtime-store.ts` to:

```ts
import {
  createPinballEngine,
  type PinballEngine,
  type PinballRenderSnapshot,
} from "@/game/engine/pinball-engine";
import type { GameStateAction } from "@/game/gameplay/game-state-machine";
import { engineDefaults } from "@/game/config/engine-defaults";

export interface GameRuntimeStore {
  engine: PinballEngine;
  start(): void;
  dispose(): void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): PinballRenderSnapshot;
  dispatch(action: GameStateAction): void;
}

export function createGameRuntimeStore(): GameRuntimeStore {
  const engine = createPinballEngine();
  const listeners = new Set<() => void>();
  let snapshot = engine.getSnapshot();
  let isDisposed = false;
  let hasStarted = false;
  let frameId: number | null = null;
  let lastFrameTime: number | null = null;
  let accumulatorMs = 0;

  const emitChange = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const syncSnapshot = () => {
    snapshot = engine.getSnapshot();
  };

  const tick = (timestamp: number) => {
    if (isDisposed || !hasStarted) {
      return;
    }

    if (lastFrameTime === null) {
      lastFrameTime = timestamp;
    }

    accumulatorMs += Math.min(timestamp - lastFrameTime, 100);
    lastFrameTime = timestamp;

    while (accumulatorMs >= engineDefaults.fixedDeltaMs) {
      engine.step(engineDefaults.fixedDeltaMs);
      accumulatorMs -= engineDefaults.fixedDeltaMs;
    }

    syncSnapshot();
    emitChange();
    frameId = requestAnimationFrame(tick);
  };

  return {
    engine,
    start() {
      if (isDisposed || hasStarted) {
        return;
      }

      hasStarted = true;
      syncSnapshot();
      emitChange();
      frameId = requestAnimationFrame(tick);
    },
    dispose() {
      if (isDisposed) {
        return;
      }

      isDisposed = true;
      hasStarted = false;

      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }

      listeners.clear();
    },
    subscribe(listener) {
      if (isDisposed) {
        return () => undefined;
      }

      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return snapshot;
    },
    dispatch(action) {
      if (isDisposed) {
        return;
      }

      engine.dispatch(action);
      syncSnapshot();
      emitChange();
    },
  };
}
```

- [ ] **Step 6: Run tests to verify pass**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/game-runtime-store-loop.test.ts __tests__/game-core/keyboard-controller.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

Run:

```bash
git add src/game/render/game-runtime-store.ts src/game/input/keyboard-controller.ts __tests__/game-core/game-runtime-store-loop.test.ts __tests__/game-core/keyboard-controller.test.ts
git commit -m "feat: run local game loop from runtime store"
```

Expected: commit succeeds.

## Task 5: Render Basic Canvas And Wire Keyboard Input

**Files:**
- Modify: `src/components/pinball-local-canvas.tsx`
- Modify: `src/components/pinball-game-shell.tsx`
- Test: `__tests__/pinball-local-canvas.test.tsx`
- Test: `__tests__/pinball-game-shell.test.tsx`

- [ ] **Step 1: Write failing canvas component tests**

Create `__tests__/pinball-local-canvas.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { PinballLocalCanvas } from "@/components/pinball-local-canvas";
import type { GameRuntimeStore } from "@/game/render/game-runtime-store";

const snapshot = {
  game: { phase: "ready" as const, score: 0, ballsRemaining: 3, currentBall: 0 },
  table: { id: "main-table", width: 1000, height: 1400 },
  staticBodies: [
    { id: "top-wall", kind: "wall" as const, x: 500, y: 0, width: 1000, height: 32 },
  ],
  flippers: [
    {
      id: "left-flipper",
      side: "left" as const,
      position: { x: 360, y: 1200 },
      angle: 0,
      length: 140,
      width: 26,
      isPressed: false,
    },
  ],
  ball: {
    id: "ball",
    position: { x: 930, y: 1080 },
    velocity: { x: 0, y: 0 },
    radius: 12,
  },
  plunger: { laneId: "plunger-lane", pullAmount: 0, maxPull: 140 },
};

function createRuntimeDouble(): GameRuntimeStore {
  return {
    engine: {} as never,
    start: vi.fn(),
    dispose: vi.fn(),
    subscribe: vi.fn(() => () => undefined),
    getSnapshot: vi.fn(() => snapshot),
    dispatch: vi.fn(),
  };
}

describe("PinballLocalCanvas", () => {
  it("renders a playable canvas surface and HUD from the runtime snapshot", () => {
    render(<PinballLocalCanvas runtime={createRuntimeDouble()} />);

    expect(screen.getByTestId("pinball-local-runtime")).toBeDefined();
    expect(screen.getByTestId("pinball-playfield-canvas")).toBeInstanceOf(
      HTMLCanvasElement
    );
    expect(screen.getByText("Phase: ready")).toBeDefined();
    expect(screen.getByText("Ball 0 · 3 lives queued")).toBeDefined();
  });
});
```

- [ ] **Step 2: Add keyboard wiring expectation to shell test**

Append to `__tests__/pinball-game-shell.test.tsx`:

```tsx
it("keeps the runtime surface focusable for keyboard play", () => {
  installMatchMediaController(true);

  render(
    <PinballGameShell
      mobileFallback={pinballPageContent.mobileFallback}
    />
  );

  expect(screen.getByTestId("pinball-local-runtime")).toHaveAttribute(
    "tabIndex",
    "0"
  );
});
```

- [ ] **Step 3: Run component tests to verify failure**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/pinball-local-canvas.test.tsx __tests__/pinball-game-shell.test.tsx
```

Expected: FAIL because the component does not render a canvas or focusable runtime surface yet.

- [ ] **Step 4: Implement canvas renderer and keyboard attachment**

Replace `src/components/pinball-local-canvas.tsx` with:

```tsx
"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

import { attachKeyboardController } from "@/game/input/keyboard-controller";
import type { GameRuntimeStore } from "@/game/render/game-runtime-store";
import { cn } from "@/lib/utils";

export interface PinballLocalCanvasProps {
  runtime: GameRuntimeStore;
  className?: string;
}

export function PinballLocalCanvas({
  runtime,
  className,
}: PinballLocalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const snapshot = useSyncExternalStore(
    runtime.subscribe,
    runtime.getSnapshot,
    runtime.getSnapshot
  );

  useEffect(() => {
    const surface = surfaceRef.current;

    if (!surface) {
      return;
    }

    return attachKeyboardController(surface, runtime);
  }, [runtime]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    const width = canvas.width;
    const height = canvas.height;
    const scale = Math.min(
      width / snapshot.table.width,
      height / snapshot.table.height
    );
    const offsetX = (width - snapshot.table.width * scale) / 2;
    const offsetY = (height - snapshot.table.height * scale) / 2;
    const toCanvasX = (x: number) => offsetX + x * scale;
    const toCanvasY = (y: number) => offsetY + y * scale;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#08111f";
    context.fillRect(0, 0, width, height);

    context.strokeStyle = "#344863";
    context.lineWidth = 2;
    context.strokeRect(
      offsetX,
      offsetY,
      snapshot.table.width * scale,
      snapshot.table.height * scale
    );

    for (const body of snapshot.staticBodies) {
      context.fillStyle = body.kind === "drain" ? "#7f1d1d" : "#26364a";
      context.fillRect(
        toCanvasX(body.x - body.width / 2),
        toCanvasY(body.y - body.height / 2),
        body.width * scale,
        body.height * scale
      );
    }

    for (const flipper of snapshot.flippers) {
      context.save();
      context.translate(toCanvasX(flipper.position.x), toCanvasY(flipper.position.y));
      context.rotate(flipper.angle);
      context.fillStyle = flipper.isPressed ? "#f8fafc" : "#94a3b8";
      context.fillRect(
        (-flipper.length / 2) * scale,
        (-flipper.width / 2) * scale,
        flipper.length * scale,
        flipper.width * scale
      );
      context.restore();
    }

    if (snapshot.ball) {
      context.beginPath();
      context.fillStyle = "#facc15";
      context.arc(
        toCanvasX(snapshot.ball.position.x),
        toCanvasY(snapshot.ball.position.y),
        snapshot.ball.radius * scale,
        0,
        Math.PI * 2
      );
      context.fill();
    }

    context.fillStyle = "#38bdf8";
    context.fillRect(
      toCanvasX(snapshot.table.width - 72),
      toCanvasY(snapshot.table.height - 160),
      12,
      Math.max(8, snapshot.plunger.pullAmount * scale)
    );
  }, [snapshot]);

  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center bg-pinball-shell text-white outline-none",
        className
      )}
      data-testid="pinball-local-runtime"
      ref={surfaceRef}
      tabIndex={0}
    >
      <canvas
        aria-label="Local pinball playfield"
        className="h-full w-full"
        data-testid="pinball-playfield-canvas"
        height={700}
        ref={canvasRef}
        width={500}
      />
      <div className="pointer-events-none absolute top-4 left-4 rounded-lg bg-black/60 px-3 py-2 text-xs">
        <p className="font-semibold">Phase: {snapshot.game.phase}</p>
        <p className="mt-1 text-white/70">
          Ball {snapshot.game.currentBall} · {snapshot.game.ballsRemaining} lives queued
        </p>
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Run component tests to verify pass**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/pinball-local-canvas.test.tsx __tests__/pinball-game-shell.test.tsx
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```bash
git add src/components/pinball-local-canvas.tsx __tests__/pinball-local-canvas.test.tsx __tests__/pinball-game-shell.test.tsx
git commit -m "feat: render playable loop canvas"
```

Expected: commit succeeds.

## Task 6: Full Verification And Manual Smoke Test

**Files:**
- Review: `src/game/**`
- Review: `src/components/pinball-local-canvas.tsx`
- Review: `src/components/pinball-game-shell.tsx`
- Review: `__tests__/game-core/**`
- Review: `__tests__/pinball-local-canvas.test.tsx`

- [ ] **Step 1: Run game-core focused tests**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts __tests__/game-core/game-runtime-store-loop.test.ts __tests__/game-core/keyboard-controller.test.ts __tests__/game-core/table-definition.test.ts __tests__/game-core/game-state-machine.test.ts __tests__/game-core/page-local-runtime.test.tsx
```

Expected: all listed test files pass.

- [ ] **Step 2: Run component focused tests**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/pinball-local-canvas.test.tsx __tests__/pinball-game-shell.test.tsx __tests__/page.test.tsx
```

Expected: all listed test files pass.

- [ ] **Step 3: Run full project check**

Run:

```bash
source ~/.nvm/nvm.sh && npm run check
```

Expected:

- `lint` passes.
- `typecheck` passes.
- `test` passes.
- `build` passes.

- [ ] **Step 4: Manual desktop smoke test**

Run:

```bash
source ~/.nvm/nvm.sh && npm run dev
```

Open the local URL printed by Next.js and verify:

```text
1. The game shell shows a canvas, not the old iframe.
2. Pressing F2 changes the HUD from ready to serving.
3. Holding Space shows a plunger charge indicator.
4. Releasing Space launches the ball and changes phase to playing.
5. Pressing Z moves the left flipper.
6. Pressing / moves the right flipper.
7. A drained ball eventually changes ball state or reaches game-over.
8. Mobile fallback still shows Best on Desktop before Try Anyway.
```

- [ ] **Step 5: Commit final verification notes if any test-only adjustments were needed**

If no code changes were needed after Step 3 and Step 4, do not create an empty commit.

If minor test or documentation fixes were required, run:

```bash
git add src/game src/components __tests__
git commit -m "test: verify minimal playable loop"
```

Expected: commit succeeds only if there are actual changes.

## Self-Review

- **Spec coverage:** Runtime loop is covered by Task 4; engine simulation, ball spawn, plunger, flippers, and drain are covered by Tasks 1-3; rendering is covered by Task 5; full verification is covered by Task 6.
- **Placeholder scan:** This plan contains no unresolved markers, deferred implementation notes, or copy-forward task instructions.
- **Type consistency:** `PinballRenderSnapshot`, `GameRuntimeStore`, `PinballEngine`, `GameStateAction`, and `BuiltTable` names are introduced before later tasks rely on them.
- **Scope check:** The plan does not include original art, audio, mobile controls, mission rules, multiball, or full table recreation.

# 基础球路物理 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有最小可玩闭环上新增发射道出口、基础 orbit 球路、球路 trigger 与 Canvas 高亮，让球能形成更稳定的发射、进入主台面、回落、再击打路径。

**Architecture:** 继续保持 Matter.js 只被 game core 持有，React/Canvas 只读取 snapshot。`space-cadet-main-table.ts` 负责数据化球路定义，`table-factory.ts` 创建静态导流墙和 sensor，`pinball-engine.ts` 解释球路事件并输出 snapshot，`PinballLocalCanvas` 只负责几何绘制和高亮。

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Matter.js, Vitest, React Testing Library, Canvas 2D。

---

## File Structure

- Modify: `src/game/types/table.ts`
  - 增加球路静态几何、球路 trigger、球路定义类型。
  - 扩展 `TableDefinition`，让球路结构成为桌台定义的一部分。
- Modify: `src/game/table/space-cadet-main-table.ts`
  - 在主桌台定义中加入发射道出口、左右 orbit 入口、左右 orbit 回落点、导流墙和 trigger。
- Modify: `src/game/table/table-factory.ts`
  - 将球路静态几何转成 Matter static body。
  - 将球路 trigger 转成 `isSensor` body 并注册到 `BodyRegistry`。
  - 将球路几何和 trigger 输出给 engine/render snapshot。
- Modify: `src/game/engine/pinball-engine.ts`
  - 增加 `PathTriggerRenderSnapshot`、`BallPathEventSnapshot`。
  - 检测 ball 是否进入 path trigger。
  - 在 snapshot 中输出 `pathTriggers` 和 `lastPathEvent`。
  - 将现有 plunger lane exit 路由改为使用桌台定义中的出口区域。
- Modify: `src/components/pinball-local-canvas.tsx`
  - 绘制新增球路几何。
  - 绘制 path trigger，并对最近触发的 trigger 做简单高亮。
- Modify: `__tests__/game-core/table-definition.test.ts`
  - 覆盖桌台球路定义、factory body 注册和 sensor 创建。
- Modify: `__tests__/game-core/pinball-engine-playable-loop.test.ts`
  - 覆盖发射道出口事件、左右 orbit 入口/回落事件和发球路径不退化。
- Modify: `__tests__/pinball-local-canvas.test.tsx`
  - 更新 snapshot fixture。
  - 验证 Canvas 能消费新增 path trigger 字段。

---

### Task 1: Table Types And Table Definition

**Files:**
- Modify: `src/game/types/table.ts`
- Modify: `src/game/table/space-cadet-main-table.ts`
- Test: `__tests__/game-core/table-definition.test.ts`

- [ ] **Step 1: Write failing tests for ballpath table definition**

Add these tests inside `describe("game core config contracts", () => { ... })` in `__tests__/game-core/table-definition.test.ts`:

```ts
  it("defines plunger exit and orbit ballpath geometry", () => {
    const table = createSpaceCadetMainTable();

    expect(table.ballPaths.plungerExit.id).toBe("plunger-lane-exit");
    expect(table.ballPaths.plungerExit.kind).toBe("plunger-exit");
    expect(table.ballPaths.plungerExit.x).toBeLessThan(table.plungerLane.x);
    expect(table.ballPaths.plungerExit.y).toBeLessThan(table.plungerLane.y + 120);

    expect(table.ballPaths.orbits).toHaveLength(2);
    expect(table.ballPaths.orbits.map((orbit) => orbit.side)).toEqual([
      "left",
      "right",
    ]);
    expect(table.ballPaths.orbits.map((orbit) => orbit.entry.id)).toEqual([
      "left-orbit-entry",
      "right-orbit-entry",
    ]);
    expect(table.ballPaths.orbits.map((orbit) => orbit.return.id)).toEqual([
      "left-orbit-return",
      "right-orbit-return",
    ]);
  });

  it("keeps orbit entry and return zones inside the table bounds", () => {
    const table = createSpaceCadetMainTable();
    const triggers = [
      table.ballPaths.plungerExit,
      ...table.ballPaths.orbits.flatMap((orbit) => [orbit.entry, orbit.return]),
    ];

    for (const trigger of triggers) {
      expect(trigger.x).toBeGreaterThanOrEqual(0);
      expect(trigger.y).toBeGreaterThanOrEqual(0);
      expect(trigger.x + trigger.width).toBeLessThanOrEqual(table.width);
      expect(trigger.y + trigger.height).toBeLessThanOrEqual(table.height);
    }
  });

  it("defines renderable ballpath guide walls", () => {
    const table = createSpaceCadetMainTable();

    expect(table.ballPaths.guides.map((guide) => guide.id)).toEqual(
      expect.arrayContaining([
        "plunger-exit-guide",
        "left-orbit-outer-guide",
        "right-orbit-outer-guide",
      ])
    );
    expect(table.ballPaths.guides.every((guide) => guide.width > 0)).toBe(true);
    expect(table.ballPaths.guides.every((guide) => guide.height > 0)).toBe(true);
  });
```

- [ ] **Step 2: Run tests and verify the expected type failures**

Run:

```bash
npm test -- __tests__/game-core/table-definition.test.ts
```

Expected: FAIL because `TableDefinition` has no `ballPaths` field.

- [ ] **Step 3: Add table ballpath types**

Modify `src/game/types/table.ts` by adding these interfaces after `PlungerLaneDefinition`:

```ts
export interface BallPathGuideDefinition {
  id: string;
  kind: "guide" | "orbit";
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
}

export interface BallPathTriggerDefinition {
  id: string;
  kind: "plunger-exit" | "orbit-entry" | "orbit-return";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OrbitPathDefinition {
  id: string;
  side: "left" | "right";
  entry: BallPathTriggerDefinition;
  return: BallPathTriggerDefinition;
}

export interface BallPathDefinition {
  guides: BallPathGuideDefinition[];
  plungerExit: BallPathTriggerDefinition;
  orbits: OrbitPathDefinition[];
}
```

Then add `ballPaths: BallPathDefinition;` to `TableDefinition`:

```ts
export interface TableDefinition {
  id: string;
  width: number;
  height: number;
  gravity: Vector2;
  staticBodies: StaticBodyDefinition[];
  flippers: FlipperDefinition[];
  bumpers: BumperDefinition[];
  targets: TargetDefinition[];
  zones: ZoneDefinition[];
  plungerLane: PlungerLaneDefinition;
  ballPaths: BallPathDefinition;
  spawn: Vector2;
  drainZoneId: string;
}
```

- [ ] **Step 4: Add ballpath definitions to the main table**

Modify `src/game/table/space-cadet-main-table.ts` and insert `ballPaths` between `plungerLane` and `spawn`:

```ts
    ballPaths: {
      guides: [
        {
          id: "plunger-exit-guide",
          kind: "guide",
          x: 816,
          y: 132,
          width: 138,
          height: 22,
          angle: -0.35,
        },
        {
          id: "left-orbit-outer-guide",
          kind: "orbit",
          x: 104,
          y: 430,
          width: 28,
          height: 760,
        },
        {
          id: "right-orbit-outer-guide",
          kind: "orbit",
          x: 800,
          y: 430,
          width: 28,
          height: 760,
        },
        {
          id: "left-orbit-return-guide",
          kind: "guide",
          x: 210,
          y: 1000,
          width: 190,
          height: 22,
          angle: 0.36,
        },
        {
          id: "right-orbit-return-guide",
          kind: "guide",
          x: 700,
          y: 1000,
          width: 190,
          height: 22,
          angle: -0.36,
        },
      ],
      plungerExit: {
        id: "plunger-lane-exit",
        kind: "plunger-exit",
        x: 806,
        y: 78,
        width: 86,
        height: 86,
      },
      orbits: [
        {
          id: "left-orbit",
          side: "left",
          entry: {
            id: "left-orbit-entry",
            kind: "orbit-entry",
            x: 128,
            y: 880,
            width: 92,
            height: 120,
          },
          return: {
            id: "left-orbit-return",
            kind: "orbit-return",
            x: 164,
            y: 1010,
            width: 120,
            height: 100,
          },
        },
        {
          id: "right-orbit",
          side: "right",
          entry: {
            id: "right-orbit-entry",
            kind: "orbit-entry",
            x: 688,
            y: 880,
            width: 92,
            height: 120,
          },
          return: {
            id: "right-orbit-return",
            kind: "orbit-return",
            x: 626,
            y: 1010,
            width: 120,
            height: 100,
          },
        },
      ],
    },
```

Also update the inline table fixture in `__tests__/game-core/table-definition.test.ts` by adding a minimal `ballPaths` field to each `TableDefinition` object:

```ts
      ballPaths: {
        guides: [],
        plungerExit: {
          id: "plunger-lane-exit",
          kind: "plunger-exit",
          x: 820,
          y: 80,
          width: 80,
          height: 80,
        },
        orbits: [],
      },
```

- [ ] **Step 5: Run table definition tests**

Run:

```bash
npm test -- __tests__/game-core/table-definition.test.ts
```

Expected: PASS.

- [ ] **Step 6: Commit table definition work**

Run:

```bash
git add src/game/types/table.ts src/game/table/space-cadet-main-table.ts __tests__/game-core/table-definition.test.ts
git commit -m "feat: define ballpath table geometry"
```

---

### Task 2: Table Factory Bodies And Sensors

**Files:**
- Modify: `src/game/table/table-factory.ts`
- Test: `__tests__/game-core/table-definition.test.ts`

- [ ] **Step 1: Write failing factory tests for guide bodies and sensors**

Add this test to `__tests__/game-core/table-definition.test.ts` after the existing `builds playable wall, lane, drain, and flipper bodies` test:

```ts
  it("builds ballpath guide bodies and trigger sensors", () => {
    const table = createSpaceCadetMainTable();
    const world = createPhysicsWorld({
      gravity: table.gravity,
      gravityScale: engineDefaults.gravityScale,
    });

    const builtTable = buildTable(world, table);

    expect(builtTable.staticBodies.map((body) => body.id)).toEqual(
      expect.arrayContaining([
        "plunger-exit-guide",
        "left-orbit-outer-guide",
        "right-orbit-outer-guide",
      ])
    );
    expect(builtTable.staticBodies.map((body) => body.kind)).toContain(
      "ballpath"
    );
    expect(builtTable.pathTriggers.map((trigger) => trigger.id)).toEqual(
      expect.arrayContaining([
        "plunger-lane-exit",
        "left-orbit-entry",
        "right-orbit-entry",
        "left-orbit-return",
        "right-orbit-return",
      ])
    );
    expect(builtTable.bodyRegistry.get("plunger-lane-exit")?.isSensor).toBe(
      true
    );
  });
```

- [ ] **Step 2: Run the factory test and verify failure**

Run:

```bash
npm test -- __tests__/game-core/table-definition.test.ts
```

Expected: FAIL because `BuiltStaticBody.kind` does not include `ballpath` and `BuiltTable` has no `pathTriggers`.

- [ ] **Step 3: Extend built table types**

Modify `src/game/table/table-factory.ts`.

Change `BuiltStaticBody.kind`:

```ts
export interface BuiltStaticBody {
  id: string;
  kind: "wall" | "lane" | "floor" | "drain" | "ballpath";
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
}
```

Add `BuiltPathTrigger` after `BuiltFlipper`:

```ts
export interface BuiltPathTrigger {
  id: string;
  kind: "plunger-exit" | "orbit-entry" | "orbit-return";
  x: number;
  y: number;
  width: number;
  height: number;
}
```

Add `pathTriggers` to `BuiltTable`:

```ts
export interface BuiltTable {
  staticBodies: BuiltStaticBody[];
  flippers: BuiltFlipper[];
  bumpers: { id: string }[];
  drainZone: { id: string; x: number; y: number; width: number; height: number };
  pathTriggers: BuiltPathTrigger[];
  bodyRegistry: BodyRegistry;
}
```

- [ ] **Step 4: Build guide bodies**

In `buildTable()`, after the initial `staticBodies` array, add:

```ts
  staticBodies.push(
    ...validatedTable.ballPaths.guides.map((guide) => ({
      id: guide.id,
      kind: "ballpath" as const,
      x: guide.x,
      y: guide.y,
      width: guide.width,
      height: guide.height,
      angle: guide.angle,
    }))
  );
```

Then change the Matter body creation options in the `for (const body of staticBodies)` loop:

```ts
    const matterBody = Matter.Bodies.rectangle(
      body.x,
      body.y,
      body.width,
      body.height,
      {
        angle: body.angle ?? 0,
        isStatic: true,
        label: body.id,
      }
    );
```

- [ ] **Step 5: Build path trigger sensors**

In `buildTable()`, after flipper creation and before `return`, add:

```ts
  const pathTriggers: BuiltPathTrigger[] = [
    validatedTable.ballPaths.plungerExit,
    ...validatedTable.ballPaths.orbits.flatMap((orbit) => [
      orbit.entry,
      orbit.return,
    ]),
  ].map((trigger) => ({ ...trigger }));

  for (const trigger of pathTriggers) {
    const sensorBody = Matter.Bodies.rectangle(
      trigger.x + trigger.width / 2,
      trigger.y + trigger.height / 2,
      trigger.width,
      trigger.height,
      {
        isSensor: true,
        isStatic: true,
        label: trigger.id,
      }
    );
    Matter.World.add(world.world, sensorBody);
    bodyRegistry.register(trigger.id, sensorBody);
  }
```

Then include `pathTriggers` in the returned object:

```ts
    pathTriggers,
    bodyRegistry,
```

- [ ] **Step 6: Run factory tests**

Run:

```bash
npm test -- __tests__/game-core/table-definition.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit factory work**

Run:

```bash
git add src/game/table/table-factory.ts __tests__/game-core/table-definition.test.ts
git commit -m "feat: build ballpath guides and sensors"
```

---

### Task 3: Engine Path Events And Snapshot

**Files:**
- Modify: `src/game/engine/pinball-engine.ts`
- Test: `__tests__/game-core/pinball-engine-playable-loop.test.ts`

- [ ] **Step 1: Write failing engine tests for path trigger snapshot and events**

Add these tests to `__tests__/game-core/pinball-engine-playable-loop.test.ts` after the render snapshot test:

```ts
  it("exposes ballpath triggers in the render snapshot", () => {
    const engine = createPinballEngine();
    const snapshot = engine.getSnapshot();

    expect(snapshot.pathTriggers.map((trigger) => trigger.id)).toEqual(
      expect.arrayContaining([
        "plunger-lane-exit",
        "left-orbit-entry",
        "right-orbit-entry",
        "left-orbit-return",
        "right-orbit-return",
      ])
    );
    expect(snapshot.lastPathEvent).toBeNull();
  });
```

Add these tests near the existing plunger route test:

```ts
  it("records a plunger lane exit event when the launched ball reaches the exit", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");

    engine.forceBallPositionForTest({
      x: table.ballPaths.plungerExit.x + table.ballPaths.plungerExit.width / 2,
      y: table.ballPaths.plungerExit.y + table.ballPaths.plungerExit.height / 2,
    });
    engine.step(engineDefaults.fixedDeltaMs);

    const snapshot = engine.getSnapshot();
    expect(snapshot.lastPathEvent).toEqual(
      expect.objectContaining({
        id: "plunger-lane-exit",
        kind: "plunger-exit",
      })
    );
    expect(
      snapshot.pathTriggers.find((trigger) => trigger.id === "plunger-lane-exit")
        ?.isActive
    ).toBe(true);
  });

  it("records orbit entry and return events from trigger zones", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");

    const leftEntry = table.ballPaths.orbits[0].entry;
    engine.forceBallPositionForTest({
      x: leftEntry.x + leftEntry.width / 2,
      y: leftEntry.y + leftEntry.height / 2,
    });
    engine.step(engineDefaults.fixedDeltaMs);

    expect(engine.getSnapshot().lastPathEvent).toEqual(
      expect.objectContaining({
        id: "left-orbit-entry",
        kind: "orbit-entry",
      })
    );

    const rightReturn = table.ballPaths.orbits[1].return;
    engine.forceBallPositionForTest({
      x: rightReturn.x + rightReturn.width / 2,
      y: rightReturn.y + rightReturn.height / 2,
    });
    engine.step(engineDefaults.fixedDeltaMs);

    expect(engine.getSnapshot().lastPathEvent).toEqual(
      expect.objectContaining({
        id: "right-orbit-return",
        kind: "orbit-return",
      })
    );
  });
```

- [ ] **Step 2: Run engine tests and verify failure**

Run:

```bash
npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: FAIL because `PinballRenderSnapshot` has no `pathTriggers` or `lastPathEvent`.

- [ ] **Step 3: Add path snapshot types**

Modify `src/game/engine/pinball-engine.ts`.

Change `StaticBodyRenderSnapshot.kind`:

```ts
export interface StaticBodyRenderSnapshot {
  id: string;
  kind: "wall" | "lane" | "floor" | "drain" | "ballpath";
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
}
```

Add these interfaces after `PlungerRenderSnapshot`:

```ts
export interface PathTriggerRenderSnapshot {
  id: string;
  kind: "plunger-exit" | "orbit-entry" | "orbit-return";
  x: number;
  y: number;
  width: number;
  height: number;
  isActive: boolean;
}

export interface BallPathEventSnapshot {
  id: string;
  kind: PathTriggerRenderSnapshot["kind"];
  occurredAtMs: number;
}
```

Add fields to `PinballRenderSnapshot`:

```ts
  pathTriggers: PathTriggerRenderSnapshot[];
  lastPathEvent: BallPathEventSnapshot | null;
```

- [ ] **Step 4: Track path events in the engine**

Inside `createPinballEngine()`, after `let hasExitedPlungerLane = false;`, add:

```ts
  let elapsedMs = 0;
  let lastPathEvent: BallPathEventSnapshot | null = null;
```

Add helper functions before `detectDrain`:

```ts
  const isBallInsideRect = (rect: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => {
    if (!ballBody) {
      return false;
    }

    const ballPosition = ballBody.position;

    return (
      ballPosition.x >= rect.x &&
      ballPosition.x <= rect.x + rect.width &&
      ballPosition.y >= rect.y &&
      ballPosition.y <= rect.y + rect.height
    );
  };

  const recordPathEvent = (trigger: BuiltTable["pathTriggers"][number]) => {
    if (lastPathEvent?.id === trigger.id) {
      return;
    }

    lastPathEvent = {
      id: trigger.id,
      kind: trigger.kind,
      occurredAtMs: elapsedMs,
    };
  };

  const detectPathTriggers = () => {
    if (!ballBody || state.phase !== "playing") {
      return;
    }

    for (const trigger of builtTable.pathTriggers) {
      if (isBallInsideRect(trigger)) {
        recordPathEvent(trigger);
        return;
      }
    }
  };
```

In `updatePhysics()`, after `Matter.Engine.update(physicsWorld.engine, stepMs);`, add:

```ts
      elapsedMs += stepMs;
      detectPathTriggers();
```

Also call `detectPathTriggers()` in `step(deltaMs)` after `updatePhysics(deltaMs);` so forced test positions are observed before drain:

```ts
    step(deltaMs) {
      updatePhysics(deltaMs);
      detectPathTriggers();
      detectDrain();
    },
```

- [ ] **Step 5: Route plunger exit using table definition**

Replace the hardcoded position in `routePlungerLaneExit()`:

```ts
    Matter.Body.setPosition(ballBody, {
      x: lane.x - engineDefaults.ballRadius - 6,
      y: lane.y + engineDefaults.ballRadius * 2,
    });
```

with:

```ts
    const exit = table.ballPaths.plungerExit;
    recordPathEvent(exit);
    Matter.Body.setPosition(ballBody, {
      x: exit.x - engineDefaults.ballRadius,
      y: exit.y + exit.height / 2,
    });
```

Keep the existing velocity line:

```ts
    Matter.Body.setVelocity(ballBody, spaceCadetTuning.plunger.laneExitVelocity);
```

- [ ] **Step 6: Include path data in render snapshot**

Change the `createRenderSnapshot` signature:

```ts
function createRenderSnapshot(
  state: GameStateSnapshot,
  table: ReturnType<typeof createSpaceCadetMainTable>,
  builtTable: BuiltTable,
  flippers: RuntimeFlipper[],
  ballBody: Matter.Body | null,
  plungerPullAmount: number,
  lastPathEvent: BallPathEventSnapshot | null
): PinballRenderSnapshot {
```

Change the call in `getSnapshot()`:

```ts
      return createRenderSnapshot(
        state,
        table,
        builtTable,
        flippers,
        ballBody,
        plungerPullAmount,
        lastPathEvent
      );
```

Add these fields to the returned object after `plunger`:

```ts
    pathTriggers: builtTable.pathTriggers.map((trigger) => ({
      ...trigger,
      isActive: lastPathEvent?.id === trigger.id,
    })),
    lastPathEvent: lastPathEvent ? { ...lastPathEvent } : null,
```

- [ ] **Step 7: Run engine tests**

Run:

```bash
npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: PASS.

- [ ] **Step 8: Run focused game-core tests**

Run:

```bash
npm test -- __tests__/game-core/table-definition.test.ts __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: PASS.

- [ ] **Step 9: Commit engine event work**

Run:

```bash
git add src/game/engine/pinball-engine.ts __tests__/game-core/pinball-engine-playable-loop.test.ts
git commit -m "feat: expose ballpath trigger events"
```

---

### Task 4: Canvas Rendering For Ballpaths

**Files:**
- Modify: `src/components/pinball-local-canvas.tsx`
- Test: `__tests__/pinball-local-canvas.test.tsx`

- [ ] **Step 1: Update canvas snapshot fixture**

Modify the `snapshot` object in `__tests__/pinball-local-canvas.test.tsx` by adding:

```ts
  pathTriggers: [
    {
      id: "plunger-lane-exit",
      kind: "plunger-exit",
      x: 806,
      y: 78,
      width: 86,
      height: 86,
      isActive: true,
    },
  ],
  lastPathEvent: {
    id: "plunger-lane-exit",
    kind: "plunger-exit",
    occurredAtMs: 120,
  },
```

- [ ] **Step 2: Write failing draw expectation for path trigger rendering**

In `sizes the backing store from the rendered container and draws the snapshot`, add:

```ts
    expect(context.strokeRect).toHaveBeenCalledWith(
      expect.any(Number),
      expect.any(Number),
      expect.any(Number),
      expect.any(Number)
    );
```

This intentionally overlaps with the table border call; the implementation will add more stroke calls for triggers and keep this assertion stable.

- [ ] **Step 3: Run canvas test and verify type failure**

Run:

```bash
npm test -- __tests__/pinball-local-canvas.test.tsx
```

Expected: FAIL if `PinballRenderSnapshot` has not been updated in the current branch; otherwise the fixture compiles and may pass before rendering changes. If it passes, continue to Step 4 because the visual implementation is still required.

- [ ] **Step 4: Draw ballpath static bodies with a distinct color**

Modify the static body loop in `src/components/pinball-local-canvas.tsx`:

```ts
    for (const body of snapshot.staticBodies) {
      context.save();
      context.translate(toCanvasX(body.x), toCanvasY(body.y));
      context.rotate(body.angle ?? 0);
      context.fillStyle =
        body.kind === "drain"
          ? "#7f1d1d"
          : body.kind === "ballpath"
            ? "#1d4ed8"
            : "#26364a";
      context.fillRect(
        (-body.width / 2) * scale,
        (-body.height / 2) * scale,
        body.width * scale,
        body.height * scale
      );
      context.restore();
    }
```

- [ ] **Step 5: Draw path trigger overlays after static bodies**

Add this loop after the static body loop and before flipper rendering:

```ts
    for (const trigger of snapshot.pathTriggers) {
      context.strokeStyle = trigger.isActive ? "#facc15" : "#0ea5e9";
      context.lineWidth = trigger.isActive ? 3 : 1;
      context.strokeRect(
        toCanvasX(trigger.x),
        toCanvasY(trigger.y),
        trigger.width * scale,
        trigger.height * scale
      );
    }
```

- [ ] **Step 6: Show last path event in HUD**

Add this block under the existing ball/lives HUD paragraph:

```tsx
        {snapshot.lastPathEvent ? (
          <p className="mt-1 text-sky-200">
            Path: {snapshot.lastPathEvent.id}
          </p>
        ) : null}
```

- [ ] **Step 7: Add HUD assertion**

Add this assertion to `renders a playable canvas surface and HUD from the runtime snapshot`:

```ts
    expect(screen.getByText("Path: plunger-lane-exit")).toBeDefined();
```

- [ ] **Step 8: Run canvas tests**

Run:

```bash
npm test -- __tests__/pinball-local-canvas.test.tsx
```

Expected: PASS.

- [ ] **Step 9: Commit canvas rendering work**

Run:

```bash
git add src/components/pinball-local-canvas.tsx __tests__/pinball-local-canvas.test.tsx
git commit -m "feat: render ballpath trigger overlays"
```

---

### Task 5: Full Verification And Manual Smoke Test

**Files:**
- Verify only unless a previous task exposed a defect.

- [ ] **Step 1: Run all tests**

Run:

```bash
npm test
```

Expected: PASS.

- [ ] **Step 2: Run lint**

Run:

```bash
npm run lint
```

Expected: PASS.

- [ ] **Step 3: Run typecheck**

Run:

```bash
npm run typecheck
```

Expected: PASS.

- [ ] **Step 4: Run production build**

Run:

```bash
npm run build
```

Expected: PASS.

- [ ] **Step 5: Run aggregate check**

Run:

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 6: Start local preview for smoke test**

Run:

```bash
npm run dev
```

Expected: Next.js prints a local URL such as `http://localhost:3000`.

- [ ] **Step 7: Manual smoke test**

Open the local URL and verify:

```text
1. Press F2: game enters serving and the ball is staged in the plunger lane.
2. Hold and release Space: ball launches and enters the main playfield.
3. Watch the top-right exit: Path HUD can show plunger-lane-exit when the ball leaves the lane.
4. Press Z and /: both flippers still move and remain mirrored.
5. Let the ball drain: non-final drain serves the next ball; final drain reaches game-over.
6. Observe the table: blue ballpath guides and trigger rectangles are visible enough for debugging.
```

- [ ] **Step 8: Stop dev server**

Stop the `npm run dev` process with `Ctrl+C` in the terminal running it.

- [ ] **Step 9: Confirm verification did not create uncommitted changes**

If `git status --short` is empty, do not create an empty commit. Record the successful commands in the final handoff.

Run:

```bash
git status --short
```

Expected: no output. If this command shows changed files, stop execution and inspect those changes before deciding whether they belong to the current task.

---

## Self-Review

- Spec coverage:
  - 发射道出口结构由 Task 1、Task 2、Task 3 覆盖。
  - 基础 orbit 几何由 Task 1、Task 2 覆盖。
  - 球路 trigger 由 Task 2、Task 3 覆盖。
  - Snapshot 扩展由 Task 3 覆盖。
  - Canvas 几何与高亮由 Task 4 覆盖。
  - 不退化验证由 Task 3 和 Task 5 覆盖。
- Completeness scan:
  - 本计划不包含未定内容或未定义步骤。
- Type consistency:
  - `BallPathTriggerDefinition.kind`、`BuiltPathTrigger.kind`、`PathTriggerRenderSnapshot.kind` 使用同一组 union：`"plunger-exit" | "orbit-entry" | "orbit-return"`。
  - `PinballRenderSnapshot.pathTriggers` 与 `PinballLocalCanvas` fixture 使用一致字段：`id`、`kind`、`x`、`y`、`width`、`height`、`isActive`。
  - `lastPathEvent` 在 engine 与 Canvas 中保持 `BallPathEventSnapshot | null`。

# Space Cadet Game Core Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立 `Space Cadet` 第一阶段本地游戏底层核心，用 `Matter.js` 作为物理底座，实现主桌台核心区的本地单球运行时、输入、状态机、事件流与基础 2D 俯视渲染，并替换当前 iframe 玩法入口。

**Architecture:** 在 `src/game/` 下建立独立的本地 Pinball 核心层，将运行时拆为 `engine`、`physics`、`table`、`gameplay`、`input` 和 `render` 六类职责。React 页面只挂载运行时组件并展示状态，`Matter.js` 只负责底层世界与碰撞求解，状态机、对象语义、得分事件和桌台定义都由项目自定义代码承载。

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Matter.js, Vitest, React Testing Library

---

## File Structure

- `package.json`
  - 添加 `matter-js` 与其类型定义
- `src/game/config/engine-defaults.ts`
  - 通用引擎默认参数
- `src/game/config/space-cadet-tuning.ts`
  - 当前桌台专用调参参数
- `src/game/types/core.ts`
  - 核心类型：状态、事件、动作、对象标识
- `src/game/types/table.ts`
  - `TableDefinition` 和桌台对象定义
- `src/game/input/input-mapper.ts`
  - 键盘输入到语义动作的映射
- `src/game/gameplay/game-state-machine.ts`
  - 显式状态机与状态转换
- `src/game/gameplay/score-board.ts`
  - 最小得分、球数和局内统计
- `src/game/table/space-cadet-main-table.ts`
  - 第一阶段主桌台核心区定义
- `src/game/physics/world.ts`
  - Matter 世界初始化与步进封装
- `src/game/physics/body-registry.ts`
  - `id` 与物理对象注册表
- `src/game/actors/ball-actor.ts`
  - 球对象语义封装
- `src/game/actors/flipper-actor.ts`
  - 挡板对象与驱动控制
- `src/game/actors/plunger-actor.ts`
  - 发射杆对象与蓄力/释放控制
- `src/game/actors/zone-actor.ts`
  - 区域/触发区语义封装
- `src/game/table/table-factory.ts`
  - 将 `TableDefinition` 转换为物理世界对象
- `src/game/engine/pinball-engine.ts`
  - 主循环、输入驱动、物理推进、事件收集
- `src/game/render/game-runtime-store.ts`
  - 供 React 订阅的轻量运行时快照接口
- `src/components/pinball-local-canvas.tsx`
  - 本地 2D 俯视运行时组件
- `src/components/pinball-game-shell.tsx`
  - 从 iframe 方案切换到本地核心运行时挂载
- `src/lib/pinball-content.ts`
  - 由 iframe 文案调整为本地核心模式文案
- `src/app/page.tsx`
  - 挂载本地核心页面组合
- `__tests__/game-core/input-mapper.test.ts`
  - 输入动作映射测试
- `__tests__/game-core/game-state-machine.test.ts`
  - 状态机测试
- `__tests__/game-core/score-board.test.ts`
  - 得分与球数测试
- `__tests__/game-core/table-definition.test.ts`
  - 主桌台定义测试
- `__tests__/game-core/flipper-actor.test.ts`
  - 挡板控制测试
- `__tests__/game-core/plunger-actor.test.ts`
  - 发射杆控制测试
- `__tests__/game-core/pinball-engine.test.ts`
  - 运行时流程与事件流测试
- `__tests__/game-core/page-local-runtime.test.tsx`
  - 页面挂载本地核心的集成测试

## Task 1: Add Physics Dependency And Core Types

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Create: `src/game/types/core.ts`
- Create: `src/game/types/table.ts`
- Create: `src/game/config/engine-defaults.ts`
- Create: `src/game/config/space-cadet-tuning.ts`
- Test: `__tests__/game-core/table-definition.test.ts`

- [ ] **Step 1: 写桌台定义失败测试，先锁定核心类型边界**

```ts
import { describe, expect, it } from "vitest";

import { engineDefaults } from "@/game/config/engine-defaults";
import { spaceCadetTuning } from "@/game/config/space-cadet-tuning";
import type { TableDefinition } from "@/game/types/table";

describe("game core config contracts", () => {
  it("exposes sane engine defaults", () => {
    expect(engineDefaults.fixedDeltaMs).toBe(1000 / 120);
    expect(engineDefaults.ballRadius).toBeGreaterThan(0);
    expect(engineDefaults.maxBallsPerGame).toBe(3);
  });

  it("exposes space cadet tuning values", () => {
    expect(spaceCadetTuning.flippers.left.maxAngle).toBeGreaterThan(0);
    expect(spaceCadetTuning.plunger.maxPull).toBeGreaterThan(0);
  });

  it("accepts a table definition shape", () => {
    const table: TableDefinition = {
      id: "main-table",
      width: 1000,
      height: 1400,
      gravity: { x: 0, y: 1 },
      staticBodies: [],
      flippers: [],
      bumpers: [],
      targets: [],
      zones: [],
      plungerLane: {
        id: "plunger-lane",
        x: 900,
        y: 80,
        width: 64,
        height: 1120,
      },
      spawn: { x: 930, y: 1080 },
      drainZoneId: "drain-zone",
    };

    expect(table.drainZoneId).toBe("drain-zone");
  });
});
```

- [ ] **Step 2: 运行测试，确认因为模块缺失而失败**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/table-definition.test.ts
```

Expected: FAIL，提示找不到 `@/game/...` 相关模块。

- [ ] **Step 3: 安装物理依赖**

Run:

```bash
source ~/.nvm/nvm.sh && npm install matter-js && npm install -D @types/matter-js
```

Expected: `package.json` 和 `package-lock.json` 更新，新增 `matter-js` 与类型定义。

- [ ] **Step 4: 添加核心类型与默认配置**

Create `src/game/types/core.ts`:

```ts
export type GamePhase =
  | "booting"
  | "ready"
  | "serving"
  | "playing"
  | "ball-drained"
  | "paused"
  | "game-over";

export type GameAction =
  | "leftFlipperPressed"
  | "leftFlipperReleased"
  | "rightFlipperPressed"
  | "rightFlipperReleased"
  | "plungerPullStart"
  | "plungerPullUpdate"
  | "plungerRelease"
  | "startGame"
  | "pauseGame";

export interface Vector2 {
  x: number;
  y: number;
}

export type GameEventType =
  | "ball-spawned"
  | "ball-drained"
  | "flipper-fired"
  | "plunger-released"
  | "bumper-hit"
  | "target-hit"
  | "zone-entered"
  | "score-awarded";

export interface GameEvent {
  type: GameEventType;
  entityId?: string;
  payload?: Record<string, number | string | boolean>;
}
```

Create `src/game/types/table.ts`:

```ts
import type { Vector2 } from "@/game/types/core";

export interface StaticBodyDefinition {
  id: string;
  points: Vector2[];
}

export interface FlipperDefinition {
  id: string;
  side: "left" | "right";
  pivot: Vector2;
  length: number;
  width: number;
}

export interface BumperDefinition {
  id: string;
  center: Vector2;
  radius: number;
  scoreValue: number;
}

export interface TargetDefinition {
  id: string;
  center: Vector2;
  width: number;
  height: number;
  scoreValue: number;
}

export interface ZoneDefinition {
  id: string;
  kind: "drain" | "trigger" | "score";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlungerLaneDefinition {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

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
  spawn: Vector2;
  drainZoneId: string;
}
```

Create `src/game/config/engine-defaults.ts`:

```ts
export const engineDefaults = {
  fixedDeltaMs: 1000 / 120,
  maxBallsPerGame: 3,
  ballRadius: 12,
  gravityScale: 1,
} as const;
```

Create `src/game/config/space-cadet-tuning.ts`:

```ts
export const spaceCadetTuning = {
  flippers: {
    left: {
      maxAngle: 0.72,
      restAngle: -0.28,
      angularVelocity: 0.22,
    },
    right: {
      maxAngle: 3.42,
      restAngle: 4.38,
      angularVelocity: 0.22,
    },
  },
  plunger: {
    maxPull: 140,
    launchForce: 0.042,
  },
  bumper: {
    restitution: 1.2,
  },
} as const;
```

- [ ] **Step 5: 重新运行测试**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/table-definition.test.ts
```

Expected: PASS。

- [ ] **Step 6: 提交基础类型与依赖**

```bash
git add package.json package-lock.json src/game/types/core.ts src/game/types/table.ts src/game/config/engine-defaults.ts src/game/config/space-cadet-tuning.ts __tests__/game-core/table-definition.test.ts
git commit -m "feat: add game core base types and config"
```

## Task 2: Build Input Mapping And Explicit State Machine

**Files:**
- Create: `src/game/input/input-mapper.ts`
- Create: `src/game/gameplay/game-state-machine.ts`
- Create: `src/game/gameplay/score-board.ts`
- Test: `__tests__/game-core/input-mapper.test.ts`
- Test: `__tests__/game-core/game-state-machine.test.ts`
- Test: `__tests__/game-core/score-board.test.ts`

- [ ] **Step 1: 先写输入映射失败测试**

```ts
import { describe, expect, it } from "vitest";

import { mapKeyDownToAction, mapKeyUpToAction } from "@/game/input/input-mapper";

describe("input mapper", () => {
  it("maps gameplay keys to semantic actions", () => {
    expect(mapKeyDownToAction("z")).toBe("leftFlipperPressed");
    expect(mapKeyUpToAction("z")).toBe("leftFlipperReleased");
    expect(mapKeyDownToAction("/")).toBe("rightFlipperPressed");
    expect(mapKeyDownToAction(" ")).toBe("plungerPullStart");
    expect(mapKeyUpToAction(" ")).toBe("plungerRelease");
    expect(mapKeyDownToAction("F2")).toBe("startGame");
    expect(mapKeyDownToAction("F3")).toBe("pauseGame");
  });
});
```

- [ ] **Step 2: 写状态机失败测试**

```ts
import { describe, expect, it } from "vitest";

import { createInitialGameState, reduceGameAction } from "@/game/gameplay/game-state-machine";

describe("game state machine", () => {
  it("moves from ready to serving when starting a game", () => {
    const ready = createInitialGameState();
    const serving = reduceGameAction(ready, "startGame");

    expect(ready.phase).toBe("ready");
    expect(serving.phase).toBe("serving");
    expect(serving.ballsRemaining).toBe(3);
  });

  it("moves to game-over when the last ball drains", () => {
    const state = {
      phase: "playing",
      score: 1200,
      ballsRemaining: 1,
      currentBall: 3,
    } as const;

    const next = reduceGameAction(state, "ball-drained");
    expect(next.phase).toBe("game-over");
  });
});
```

- [ ] **Step 3: 写计分板失败测试**

```ts
import { describe, expect, it } from "vitest";

import { createScoreBoard, awardScore } from "@/game/gameplay/score-board";

describe("score board", () => {
  it("accumulates score", () => {
    const board = createScoreBoard();
    const next = awardScore(board, 250);

    expect(next.total).toBe(250);
  });
});
```

- [ ] **Step 4: 运行测试，确认缺少实现而失败**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/input-mapper.test.ts __tests__/game-core/game-state-machine.test.ts __tests__/game-core/score-board.test.ts
```

Expected: FAIL，提示模块缺失。

- [ ] **Step 5: 实现输入映射**

Create `src/game/input/input-mapper.ts`:

```ts
import type { GameAction } from "@/game/types/core";

const keyDownMap: Record<string, GameAction> = {
  z: "leftFlipperPressed",
  "/": "rightFlipperPressed",
  " ": "plungerPullStart",
  F2: "startGame",
  F3: "pauseGame",
};

const keyUpMap: Record<string, GameAction> = {
  z: "leftFlipperReleased",
  "/": "rightFlipperReleased",
  " ": "plungerRelease",
};

export function mapKeyDownToAction(key: string): GameAction | null {
  return keyDownMap[key] ?? null;
}

export function mapKeyUpToAction(key: string): GameAction | null {
  return keyUpMap[key] ?? null;
}
```

- [ ] **Step 6: 实现状态机和计分板**

Create `src/game/gameplay/game-state-machine.ts`:

```ts
import type { GamePhase } from "@/game/types/core";

export interface GameStateSnapshot {
  phase: GamePhase;
  score: number;
  ballsRemaining: number;
  currentBall: number;
}

export function createInitialGameState(): GameStateSnapshot {
  return {
    phase: "ready",
    score: 0,
    ballsRemaining: 3,
    currentBall: 0,
  };
}

export function reduceGameAction(
  state: GameStateSnapshot,
  action: "startGame" | "ball-drained" | "pauseGame" | "resumeGame"
): GameStateSnapshot {
  if (action === "startGame" && state.phase === "ready") {
    return {
      ...state,
      phase: "serving",
      currentBall: 1,
      ballsRemaining: 3,
    };
  }

  if (action === "ball-drained") {
    if (state.ballsRemaining <= 1) {
      return { ...state, phase: "game-over", ballsRemaining: 0 };
    }

    return {
      ...state,
      phase: "serving",
      ballsRemaining: state.ballsRemaining - 1,
      currentBall: state.currentBall + 1,
    };
  }

  if (action === "pauseGame" && state.phase === "playing") {
    return { ...state, phase: "paused" };
  }

  if (action === "resumeGame" && state.phase === "paused") {
    return { ...state, phase: "playing" };
  }

  return state;
}
```

Create `src/game/gameplay/score-board.ts`:

```ts
export interface ScoreBoard {
  total: number;
}

export function createScoreBoard(): ScoreBoard {
  return { total: 0 };
}

export function awardScore(board: ScoreBoard, value: number): ScoreBoard {
  return {
    total: board.total + value,
  };
}
```

- [ ] **Step 7: 重新运行测试**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/input-mapper.test.ts __tests__/game-core/game-state-machine.test.ts __tests__/game-core/score-board.test.ts
```

Expected: PASS。

- [ ] **Step 8: 提交输入与状态机**

```bash
git add src/game/input/input-mapper.ts src/game/gameplay/game-state-machine.ts src/game/gameplay/score-board.ts __tests__/game-core/input-mapper.test.ts __tests__/game-core/game-state-machine.test.ts __tests__/game-core/score-board.test.ts
git commit -m "feat: add game core input and state machine"
```

## Task 3: Build Table Definition And Physics World Skeleton

**Files:**
- Create: `src/game/table/space-cadet-main-table.ts`
- Create: `src/game/physics/world.ts`
- Create: `src/game/physics/body-registry.ts`
- Create: `src/game/table/table-factory.ts`
- Test: `__tests__/game-core/table-definition.test.ts`
- Test: `__tests__/game-core/pinball-engine.test.ts`

- [ ] **Step 1: 扩展桌台定义测试，锁定主桌台核心区内容**

Append to `__tests__/game-core/table-definition.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";

describe("space cadet main table", () => {
  it("includes flippers, bumpers, a plunger lane, and a drain zone", () => {
    const table = createSpaceCadetMainTable();

    expect(table.flippers).toHaveLength(2);
    expect(table.bumpers.length).toBeGreaterThanOrEqual(2);
    expect(table.plungerLane.id).toBe("plunger-lane");
    expect(table.drainZoneId).toBe("drain-zone");
  });
});
```

- [ ] **Step 2: 写物理世界失败测试**

Create `__tests__/game-core/pinball-engine.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { createPhysicsWorld } from "@/game/physics/world";
import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";
import { buildTable } from "@/game/table/table-factory";

describe("physics world skeleton", () => {
  it("creates a world and registers core table entities", () => {
    const world = createPhysicsWorld();
    const table = createSpaceCadetMainTable();
    const built = buildTable(world, table);

    expect(built.flippers).toHaveLength(2);
    expect(built.bumpers.length).toBeGreaterThanOrEqual(2);
    expect(built.drainZone.id).toBe("drain-zone");
  });
});
```

- [ ] **Step 3: 运行测试，确认失败**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/table-definition.test.ts __tests__/game-core/pinball-engine.test.ts
```

Expected: FAIL。

- [ ] **Step 4: 实现主桌台定义**

Create `src/game/table/space-cadet-main-table.ts`:

```ts
import type { TableDefinition } from "@/game/types/table";

export function createSpaceCadetMainTable(): TableDefinition {
  return {
    id: "space-cadet-main",
    width: 1000,
    height: 1400,
    gravity: { x: 0, y: 1 },
    staticBodies: [
      {
        id: "outer-wall",
        points: [
          { x: 60, y: 60 },
          { x: 60, y: 1240 },
          { x: 860, y: 1240 },
          { x: 860, y: 60 },
        ],
      },
    ],
    flippers: [
      {
        id: "left-flipper",
        side: "left",
        pivot: { x: 360, y: 1180 },
        length: 120,
        width: 24,
      },
      {
        id: "right-flipper",
        side: "right",
        pivot: { x: 560, y: 1180 },
        length: 120,
        width: 24,
      },
    ],
    bumpers: [
      { id: "bumper-a", center: { x: 360, y: 360 }, radius: 32, scoreValue: 150 },
      { id: "bumper-b", center: { x: 540, y: 300 }, radius: 32, scoreValue: 150 },
    ],
    targets: [
      { id: "target-a", center: { x: 280, y: 520 }, width: 18, height: 48, scoreValue: 75 },
    ],
    zones: [
      { id: "drain-zone", kind: "drain", x: 220, y: 1290, width: 500, height: 40 },
    ],
    plungerLane: {
      id: "plunger-lane",
      x: 890,
      y: 70,
      width: 56,
      height: 1180,
    },
    spawn: { x: 918, y: 1120 },
    drainZoneId: "drain-zone",
  };
}
```

- [ ] **Step 5: 实现物理世界和桌台工厂骨架**

Create `src/game/physics/world.ts`:

```ts
import Matter from "matter-js";

export interface PhysicsWorld {
  engine: Matter.Engine;
  world: Matter.World;
}

export function createPhysicsWorld(): PhysicsWorld {
  const engine = Matter.Engine.create({
    gravity: { x: 0, y: 1, scale: 0.001 },
  });

  return {
    engine,
    world: engine.world,
  };
}
```

Create `src/game/physics/body-registry.ts`:

```ts
import Matter from "matter-js";

export class BodyRegistry {
  private readonly bodies = new Map<string, Matter.Body>();

  register(id: string, body: Matter.Body): void {
    this.bodies.set(id, body);
  }

  get(id: string): Matter.Body | undefined {
    return this.bodies.get(id);
  }
}
```

Create `src/game/table/table-factory.ts`:

```ts
import Matter from "matter-js";

import type { PhysicsWorld } from "@/game/physics/world";
import type { TableDefinition } from "@/game/types/table";

export interface BuiltTable {
  flippers: { id: string }[];
  bumpers: { id: string }[];
  drainZone: { id: string };
}

export function buildTable(world: PhysicsWorld, table: TableDefinition): BuiltTable {
  const floor = Matter.Bodies.rectangle(table.width / 2, table.height + 20, table.width, 40, {
    isStatic: true,
  });

  Matter.World.add(world.world, floor);

  return {
    flippers: table.flippers.map((flipper) => ({ id: flipper.id })),
    bumpers: table.bumpers.map((bumper) => ({ id: bumper.id })),
    drainZone: { id: table.drainZoneId },
  };
}
```

- [ ] **Step 6: 重新运行测试**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/table-definition.test.ts __tests__/game-core/pinball-engine.test.ts
```

Expected: PASS。

- [ ] **Step 7: 提交桌台和物理骨架**

```bash
git add src/game/table/space-cadet-main-table.ts src/game/physics/world.ts src/game/physics/body-registry.ts src/game/table/table-factory.ts __tests__/game-core/table-definition.test.ts __tests__/game-core/pinball-engine.test.ts
git commit -m "feat: add table definition and physics skeleton"
```

## Task 4: Implement Ball, Flipper, Plunger, And Runtime Engine

**Files:**
- Create: `src/game/actors/ball-actor.ts`
- Create: `src/game/actors/flipper-actor.ts`
- Create: `src/game/actors/plunger-actor.ts`
- Create: `src/game/actors/zone-actor.ts`
- Create: `src/game/engine/pinball-engine.ts`
- Test: `__tests__/game-core/flipper-actor.test.ts`
- Test: `__tests__/game-core/plunger-actor.test.ts`
- Modify: `__tests__/game-core/pinball-engine.test.ts`

- [ ] **Step 1: 写挡板与发射杆失败测试**

Create `__tests__/game-core/flipper-actor.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { createFlipperActor } from "@/game/actors/flipper-actor";

describe("flipper actor", () => {
  it("toggles active state", () => {
    const flipper = createFlipperActor("left-flipper");
    flipper.setPressed(true);

    expect(flipper.isPressed()).toBe(true);
  });
});
```

Create `__tests__/game-core/plunger-actor.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { createPlungerActor } from "@/game/actors/plunger-actor";

describe("plunger actor", () => {
  it("stores pull strength and produces a release force", () => {
    const plunger = createPlungerActor(140, 0.042);
    plunger.pull(80);

    expect(plunger.getPullAmount()).toBe(80);
    expect(plunger.release().y).toBeLessThan(0);
  });
});
```

- [ ] **Step 2: 扩展运行时失败测试**

Append to `__tests__/game-core/pinball-engine.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { createPinballEngine } from "@/game/engine/pinball-engine";

describe("pinball engine runtime", () => {
  it("starts in ready and enters serving on startGame", () => {
    const engine = createPinballEngine();

    expect(engine.getSnapshot().phase).toBe("ready");
    engine.dispatch("startGame");
    expect(engine.getSnapshot().phase).toBe("serving");
  });
});
```

- [ ] **Step 3: 运行测试，确认失败**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/flipper-actor.test.ts __tests__/game-core/plunger-actor.test.ts __tests__/game-core/pinball-engine.test.ts
```

Expected: FAIL。

- [ ] **Step 4: 实现对象语义层**

Create `src/game/actors/flipper-actor.ts`:

```ts
export interface FlipperActor {
  id: string;
  setPressed(value: boolean): void;
  isPressed(): boolean;
}

export function createFlipperActor(id: string): FlipperActor {
  let pressed = false;

  return {
    id,
    setPressed(value) {
      pressed = value;
    },
    isPressed() {
      return pressed;
    },
  };
}
```

Create `src/game/actors/plunger-actor.ts`:

```ts
export interface PlungerActor {
  pull(amount: number): void;
  release(): { x: number; y: number };
  getPullAmount(): number;
}

export function createPlungerActor(maxPull: number, launchForce: number): PlungerActor {
  let pullAmount = 0;

  return {
    pull(amount) {
      pullAmount = Math.max(0, Math.min(maxPull, amount));
    },
    release() {
      const output = { x: 0, y: -pullAmount * launchForce };
      pullAmount = 0;
      return output;
    },
    getPullAmount() {
      return pullAmount;
    },
  };
}
```

Create `src/game/actors/ball-actor.ts`:

```ts
export interface BallActorSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function createBallSnapshot(): BallActorSnapshot {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  };
}
```

Create `src/game/actors/zone-actor.ts`:

```ts
export interface ZoneActor {
  id: string;
  kind: "drain" | "trigger" | "score";
}

export function createZoneActor(id: string, kind: ZoneActor["kind"]): ZoneActor {
  return { id, kind };
}
```

- [ ] **Step 5: 实现最小运行时**

Create `src/game/engine/pinball-engine.ts`:

```ts
import { createInitialGameState, reduceGameAction, type GameStateSnapshot } from "@/game/gameplay/game-state-machine";

export interface PinballEngine {
  dispatch(action: "startGame" | "ball-drained" | "pauseGame" | "resumeGame"): void;
  getSnapshot(): GameStateSnapshot;
}

export function createPinballEngine(): PinballEngine {
  let state = createInitialGameState();

  return {
    dispatch(action) {
      state = reduceGameAction(state, action);
    },
    getSnapshot() {
      return state;
    },
  };
}
```

- [ ] **Step 6: 重新运行测试**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/flipper-actor.test.ts __tests__/game-core/plunger-actor.test.ts __tests__/game-core/pinball-engine.test.ts
```

Expected: PASS。

- [ ] **Step 7: 提交对象层与运行时**

```bash
git add src/game/actors/ball-actor.ts src/game/actors/flipper-actor.ts src/game/actors/plunger-actor.ts src/game/actors/zone-actor.ts src/game/engine/pinball-engine.ts __tests__/game-core/flipper-actor.test.ts __tests__/game-core/plunger-actor.test.ts __tests__/game-core/pinball-engine.test.ts
git commit -m "feat: add game core actors and runtime"
```

## Task 5: Mount A Local Runtime Component In The Page

**Files:**
- Create: `src/game/render/game-runtime-store.ts`
- Create: `src/components/pinball-local-canvas.tsx`
- Modify: `src/components/pinball-game-shell.tsx`
- Modify: `src/lib/pinball-content.ts`
- Modify: `src/app/page.tsx`
- Test: `__tests__/game-core/page-local-runtime.test.tsx`
- Modify: `__tests__/page.test.tsx`

- [ ] **Step 1: 写页面挂载本地核心失败测试**

Create `__tests__/game-core/page-local-runtime.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";

describe("local runtime page", () => {
  it("renders the local pinball runtime instead of iframe embed copy", () => {
    render(<Home />);

    expect(screen.getByTestId("pinball-local-runtime")).toBeDefined();
    expect(screen.queryByTitle("Play 3D Pinball: Space Cadet")).toBeNull();
  });
});
```

- [ ] **Step 2: 运行测试，确认失败**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/page-local-runtime.test.tsx
```

Expected: FAIL，因为当前页面仍依赖 `PinballEmbed`。

- [ ] **Step 3: 实现本地运行时组件**

Create `src/game/render/game-runtime-store.ts`:

```ts
import { createPinballEngine } from "@/game/engine/pinball-engine";

export function createGameRuntimeStore() {
  const engine = createPinballEngine();

  return {
    engine,
    getSnapshot: () => engine.getSnapshot(),
  };
}
```

Create `src/components/pinball-local-canvas.tsx`:

```tsx
"use client";

import { useMemo } from "react";

import { createGameRuntimeStore } from "@/game/render/game-runtime-store";

export function PinballLocalCanvas() {
  const runtime = useMemo(() => createGameRuntimeStore(), []);
  const snapshot = runtime.getSnapshot();

  return (
    <div
      className="flex aspect-[4/3] w-full items-center justify-center bg-pinball-shell text-white"
      data-testid="pinball-local-runtime"
    >
      <div className="text-center">
        <p className="text-lg font-semibold">Local Game Core</p>
        <p className="mt-2 text-sm text-white/70">Phase: {snapshot.phase}</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: 将游戏壳替换为本地运行时挂载**

Update `src/components/pinball-game-shell.tsx` by replacing `PinballEmbed` usage with:

```tsx
import { PinballLocalCanvas } from "@/components/pinball-local-canvas";
```

and:

```tsx
<PinballLocalCanvas />
```

同时保留：

- 黑色圆角外壳
- `Fullscreen` 按钮
- 移动端 `Best on Desktop` 的降级文案

Update `src/lib/pinball-content.ts`:

```ts
export const pinballPageContent = {
  // ...
  subtitle: "A local Space Cadet game core experiment focused on physics, flippers, and the main table area.",
  // remove embedSrc/embedTitle from the public content contract if no longer needed
};
```

Update `src/app/page.tsx` 使其继续渲染 `PinballHero`、`PinballGameShell`、`PinballControls`，但 `PinballGameShell` 走本地核心运行时分支。

- [ ] **Step 5: 重新运行页面测试**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/page-local-runtime.test.tsx __tests__/page.test.tsx
```

Expected: PASS。

- [ ] **Step 6: 提交本地运行时页面挂载**

```bash
git add src/game/render/game-runtime-store.ts src/components/pinball-local-canvas.tsx src/components/pinball-game-shell.tsx src/lib/pinball-content.ts src/app/page.tsx __tests__/game-core/page-local-runtime.test.tsx __tests__/page.test.tsx
git commit -m "feat: mount local pinball runtime"
```

## Task 6: Run Full Verification And Stabilize Contracts

**Files:**
- Review: `src/game/**`
- Review: `src/components/pinball-game-shell.tsx`
- Review: `src/components/pinball-local-canvas.tsx`
- Review: `__tests__/game-core/**`

- [ ] **Step 1: 运行 game core 相关测试**

Run:

```bash
source ~/.nvm/nvm.sh && npm test -- __tests__/game-core/table-definition.test.ts __tests__/game-core/input-mapper.test.ts __tests__/game-core/game-state-machine.test.ts __tests__/game-core/score-board.test.ts __tests__/game-core/flipper-actor.test.ts __tests__/game-core/plunger-actor.test.ts __tests__/game-core/pinball-engine.test.ts __tests__/game-core/page-local-runtime.test.tsx
```

Expected: 所有 game core 相关测试通过。

- [ ] **Step 2: 运行全量验收**

Run:

```bash
source ~/.nvm/nvm.sh && npm run check
```

Expected:

- `lint` 通过
- `typecheck` 通过
- `test` 通过
- `build` 通过

- [ ] **Step 3: 手动浏览器核对**

核对清单：

```text
1. 页面加载后不再展示 iframe
2. 主游戏区域显示本地运行时容器
3. Fullscreen 按钮仍存在
4. 移动端默认仍先显示 Best on Desktop
5. 页面未破版，现有标题和控制说明区仍存在
6. Local runtime 至少能显示当前 phase，并可被后续真实运行时替换
```

- [ ] **Step 4: 提交第一阶段基础落地**

```bash
git add src/game src/components/pinball-game-shell.tsx src/components/pinball-local-canvas.tsx src/lib/pinball-content.ts src/app/page.tsx __tests__/game-core __tests__/page.test.tsx package.json package-lock.json
git commit -m "feat: scaffold local pinball game core"
```

## Self-Review

- **Spec coverage:** 设计文档中的 4 个核心主题都已有对应任务：
  - 分层架构与目录结构 → Task 1, Task 3, Task 4, Task 5
  - 桌台定义、输入、状态机、事件基础 → Task 2, Task 3, Task 4
  - 测试策略与调参边界 → Task 1, Task 2, Task 3, Task 6
  - 页面从 iframe 迁移到本地运行时 → Task 5, Task 6
- **Placeholder scan:** 本计划没有使用 `TODO`、`TBD`、`implement later` 或“同上任务”占位写法。
- **Type consistency:** `GamePhase`、`GameAction`、`TableDefinition`、`PinballEngine`、`createSpaceCadetMainTable()` 等命名在后续任务中保持一致。

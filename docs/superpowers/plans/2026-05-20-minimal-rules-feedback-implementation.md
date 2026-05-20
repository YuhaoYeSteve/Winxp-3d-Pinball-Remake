# 最小规则反馈闭环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有基础球路物理上新增得分规则、Combo 系统、目标灯系统，让玩家能看到分数变化、Combo 计数和点亮的目标灯，建立最小正反馈闭环。

**Architecture:** 继续保持 Matter.js 只被 game core 持有，React/Canvas 只读取 snapshot。`space-cadet-tuning.ts` 定义规则常量，`score-board.ts` 扩展状态管理，`pinball-engine.ts` 实现规则逻辑并输出 snapshot，`PinballLocalCanvas` 只负责绘制 HUD 信息。

**Tech Stack:** Next.js 16, React 19, TypeScript strict, Matter.js, Vitest, React Testing Library, Canvas 2D。

---

## File Structure

- Modify: `src/game/config/space-cadet-tuning.ts`
  - 新增得分规则常量、Combo 倍数和超时配置。
- Modify: `src/game/gameplay/score-board.ts`
  - 扩展 ScoreBoard 状态：增加 combo、comboMultiplier、litTargets。
  - 新增方法：addScore(points)、bumpCombo()、resetCombo()、lightTarget(id)、resetTargets()。
- Modify: `src/game/types/core.ts`
  - 扩展 ScoreBoardRenderSnapshot 增加 combo、comboMultiplier、litTargets。
- Modify: `src/game/engine/pinball-engine.ts`
  - 引入规则常量，根据 lastPathEvent 计算得分、更新 Combo、点亮目标灯。
  - 在 snapshot 中输出更新后的 ScoreBoard 状态。
  - 新球和 game-over 时正确重置目标灯和 Combo。
- Modify: `src/components/pinball-local-canvas.tsx`
  - 在 HUD 中显示 Combo 倍数和已点亮的目标灯。
- Modify: `__tests__/game-core/pinball-engine-playable-loop.test.ts`
  - 覆盖单触发得分、Combo 连续得分、Combo 超时、目标灯点亮与重置。
- Modify: `__tests__/pinball-local-canvas.test.tsx`
  - 更新 snapshot fixture，验证 HUD 能消费新增字段。

---

### Task 1: Add Rules Tuning Constants

**Files:**
- Modify: `src/game/config/space-cadet-tuning.ts`

- [ ] **Step 1: Add scoring and combo constants**

Append these to the export:

```ts
export const spaceCadetTuning = {
  // ... existing constants ...

  scoring: {
    plungerLaneExit: 1000,
    orbitEntry: 500,
    orbitReturn: 1000,
  },

  combo: {
    maxMultiplier: 2.0,
    timeoutMs: 3000,
  },
};
```

- [ ] **Step 2: Commit tuning work**

```bash
git add src/game/config/space-cadet-tuning.ts
git commit -m "feat: add scoring and combo tuning constants"
```

---

### Task 2: Extend ScoreBoard With Combo And Targets

**Files:**
- Modify: `src/game/gameplay/score-board.ts`
- Test: `__tests__/game-core/pinball-engine-playable-loop.test.ts`

- [ ] **Step 1: Write failing tests for ScoreBoard extension**

Add these tests to `__tests__/game-core/pinball-engine-playable-loop.test.ts` after the existing table definition tests:

```ts
describe("score board contracts", () => {
  it("starts with zero combo and no lit targets", () => {
    const scoreBoard = createScoreBoard();
    const snapshot = scoreBoard.getSnapshot();

    expect(snapshot.score).toBe(0);
    expect(snapshot.combo).toBe(0);
    expect(snapshot.comboMultiplier).toBe(1.0);
    expect(snapshot.litTargets).toEqual([]);
  });

  it("adds score without changing combo", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.addScore(1000);
    const snapshot = scoreBoard.getSnapshot();

    expect(snapshot.score).toBe(1000);
    expect(snapshot.combo).toBe(0);
  });

  it("bumps combo and applies multiplier", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.bumpCombo();
    expect(scoreBoard.getSnapshot().combo).toBe(1);
    expect(scoreBoard.getSnapshot().comboMultiplier).toBe(1.5);

    scoreBoard.bumpCombo();
    scoreBoard.bumpCombo();
    expect(scoreBoard.getSnapshot().combo).toBe(3);
    expect(scoreBoard.getSnapshot().comboMultiplier).toBe(2.0);
  });

  it("resets combo to zero and multiplier to one", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.bumpCombo();
    scoreBoard.resetCombo();

    const snapshot = scoreBoard.getSnapshot();
    expect(snapshot.combo).toBe(0);
    expect(snapshot.comboMultiplier).toBe(1.0);
  });

  it("lights targets and keeps them in a set", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.lightTarget("plunger-lane-exit");
    scoreBoard.lightTarget("left-orbit-entry");
    scoreBoard.lightTarget("plunger-lane-exit"); // Duplicate should not cause duplicates

    const snapshot = scoreBoard.getSnapshot();
    expect(snapshot.litTargets).toEqual(
      expect.arrayContaining(["plunger-lane-exit", "left-orbit-entry"])
    );
    expect(snapshot.litTargets).toHaveLength(2);
  });

  it("resets targets without changing score", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.addScore(1000);
    scoreBoard.lightTarget("plunger-lane-exit");
    scoreBoard.resetTargets();

    const snapshot = scoreBoard.getSnapshot();
    expect(snapshot.score).toBe(1000);
    expect(snapshot.litTargets).toEqual([]);
  });
});
```

- [ ] **Step 2: Run ScoreBoard tests and verify failures**

```bash
npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: FAIL because `ScoreBoard` does not have the new fields and methods.

- [ ] **Step 3: Extend ScoreBoard type and implementation**

Modify `src/game/types/core.ts` and expand `ScoreBoardRenderSnapshot`:

```ts
export interface ScoreBoardRenderSnapshot {
  score: number;
  balls: number;
  ballsRemaining: number;
  combo: number;
  comboMultiplier: number;
  litTargets: string[];
}
```

Then modify `src/game/gameplay/score-board.ts`:

```ts
export interface ScoreBoard {
  getSnapshot(): ScoreBoardRenderSnapshot;
  addScore(points: number): void;
  bumpCombo(): void;
  resetCombo(): void;
  lightTarget(targetId: string): void;
  resetTargets(): void;
  // ... existing methods (startGame, ballDrained, gameOver) remain
}

export function createScoreBoard(): ScoreBoard {
  let score = 0;
  let balls = 0;
  let ballsRemaining = 0;
  let combo = 0;
  let comboMultiplier = 1.0;
  let litTargets = new Set<string>();

  return {
    getSnapshot() {
      return {
        score,
        balls,
        ballsRemaining,
        combo,
        comboMultiplier,
        litTargets: Array.from(litTargets),
      };
    },

    addScore(points: number) {
      score += points;
    },

    bumpCombo() {
      combo += 1;
      comboMultiplier = Math.min(
        1.0 + combo * 0.5,
        spaceCadetTuning.combo.maxMultiplier
      );
    },

    resetCombo() {
      combo = 0;
      comboMultiplier = 1.0;
    },

    lightTarget(targetId: string) {
      litTargets.add(targetId);
    },

    resetTargets() {
      litTargets.clear();
    },

    // ... keep existing startGame, ballDrained, gameOver methods unchanged
  };
}
```

Make sure to import `spaceCadetTuning` in `score-board.ts`.

- [ ] **Step 4: Run ScoreBoard tests**

```bash
npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit ScoreBoard work**

```bash
git add src/game/gameplay/score-board.ts src/game/types/core.ts __tests__/game-core/pinball-engine-playable-loop.test.ts
git commit -m "feat: extend score board with combo and targets"
```

---

### Task 3: Implement Rules Logic In PinballEngine

**Files:**
- Modify: `src/game/engine/pinball-engine.ts`
- Test: `__tests__/game-core/pinball-engine-playable-loop.test.ts`

- [ ] **Step 1: Write failing engine rules tests**

Add these tests to `__tests__/game-core/pinball-engine-playable-loop.test.ts`:

```ts
describe("pinball engine rules feedback", () => {
  it("adds base score when the ball triggers plunger lane exit", () => {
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

    expect(engine.getSnapshot().scoreBoard.score).toBe(
      spaceCadetTuning.scoring.plungerLaneExit
    );
    expect(engine.getSnapshot().scoreBoard.litTargets).toContain(
      "plunger-lane-exit"
    );
  });

  it("bumps combo and applies multiplier for consecutive orbit triggers", () => {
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

    const leftReturn = table.ballPaths.orbits[0].return;
    engine.forceBallPositionForTest({
      x: leftReturn.x + leftReturn.width / 2,
      y: leftReturn.y + leftReturn.height / 2,
    });
    engine.step(engineDefaults.fixedDeltaMs);

    expect(engine.getSnapshot().scoreBoard.combo).toBeGreaterThanOrEqual(1);
    expect(engine.getSnapshot().scoreBoard.comboMultiplier).toBeGreaterThan(1.0);
  });

  it("resets targets and combo when a new ball is served", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");

    // Trigger exit to light target
    const exit = table.ballPaths.plungerExit;
    engine.forceBallPositionForTest({
      x: exit.x + exit.width / 2,
      y: exit.y + exit.height / 2,
    });
    engine.step(engineDefaults.fixedDeltaMs);

    // Drain first ball
    engine.forceBallPositionForTest({ x: 500, y: 1420 });
    engine.step(engineDefaults.fixedDeltaMs);

    const snapshot = engine.getSnapshot();
    expect(snapshot.scoreBoard.litTargets).toEqual([]);
    expect(snapshot.scoreBoard.combo).toBe(0);
    expect(snapshot.scoreBoard.score).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run rules tests and verify failures**

```bash
npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: FAIL because engine does not yet process path events into rules changes.

- [ ] **Step 3: Add rules state and helpers in pinball-engine.ts**

Inside `createPinballEngine()` after `let lastPathEvent = null;`, add:

```ts
  let comboTimeoutAtMs: number | null = null;
  let lastProcessedPathEventId: string | null = null;
```

Add a helper function after `recordPathEvent`:

```ts
  const processPathEventForRules = (event: BallPathEventSnapshot) => {
    if (lastProcessedPathEventId === event.id) {
      return;
    }
    lastProcessedPathEventId = event.id;

    // Look up base points
    let basePoints = 0;
    if (event.kind === "plunger-exit") {
      basePoints = spaceCadetTuning.scoring.plungerLaneExit;
    } else if (event.kind === "orbit-entry") {
      basePoints = spaceCadetTuning.scoring.orbitEntry;
    } else if (event.kind === "orbit-return") {
      basePoints = spaceCadetTuning.scoring.orbitReturn;
    }

    // Apply combo multiplier
    const snapshot = scoreBoard.getSnapshot();
    const points = Math.round(basePoints * snapshot.comboMultiplier);
    if (points > 0) {
      scoreBoard.addScore(points);
    }

    // Light target
    scoreBoard.lightTarget(event.id);

    // Bump combo for orbit events (entry + return)
    if (event.kind === "orbit-entry" || event.kind === "orbit-return") {
      scoreBoard.bumpCombo();
      comboTimeoutAtMs = elapsedMs + spaceCadetTuning.combo.timeoutMs;
    }

    // Reset combo timeout even for plunger exit, but don't bump combo
    if (event.kind === "plunger-exit") {
      comboTimeoutAtMs = elapsedMs + spaceCadetTuning.combo.timeoutMs;
    }
  };

  const checkComboTimeout = () => {
    if (comboTimeoutAtMs === null) {
      return;
    }
    if (elapsedMs >= comboTimeoutAtMs) {
      scoreBoard.resetCombo();
      comboTimeoutAtMs = null;
    }
  };
```

- [ ] **Step 4: Call rules helpers in the engine step**

In `updatePhysics()`, after `detectPathTriggers();`, add:

```ts
      checkComboTimeout();
      if (lastPathEvent) {
        processPathEventForRules(lastPathEvent);
      }
```

- [ ] **Step 5: Reset rules state on new ball and game-over**

Where you currently call `resetPathTriggerStatePerBall();` (or in the ball spawn logic), add:

```ts
  scoreBoard.resetTargets();
  scoreBoard.resetCombo();
  comboTimeoutAtMs = null;
  lastProcessedPathEventId = null;
```

Also ensure `resetPathTriggerStatePerBall` exists and is called on new ball/game-over.

- [ ] **Step 6: Include updated ScoreBoard in render snapshot**

Modify `getSnapshot()` so it returns the full updated `scoreBoard.getSnapshot()`:

```ts
    return createRenderSnapshot(
      // ... existing arguments ...
    );
```

Also update `createRenderSnapshot` to accept and propagate the full score board snapshot, or just forward `scoreBoard.getSnapshot()` directly.

- [ ] **Step 7: Run engine rules tests**

```bash
npm test -- __tests__/game-core/pinball-engine-playable-loop.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit engine rules work**

```bash
git add src/game/engine/pinball-engine.ts __tests__/game-core/pinball-engine-playable-loop.test.ts
git commit -m "feat: implement rules feedback in pinball engine"
```

---

### Task 4: Update Canvas HUD With Combo And Targets

**Files:**
- Modify: `src/components/pinball-local-canvas.tsx`
- Test: `__tests__/pinball-local-canvas.test.tsx`

- [ ] **Step 1: Update canvas snapshot fixture**

Modify the `snapshot` object in `__tests__/pinball-local-canvas.test.tsx` by expanding the scoreBoard:

```ts
  scoreBoard: {
    score: 1000,
    balls: 3,
    ballsRemaining: 2,
    combo: 1,
    comboMultiplier: 1.5,
    litTargets: ["plunger-lane-exit"],
  },
```

- [ ] **Step 2: Add HUD elements for combo and targets**

Modify `PinballLocalCanvas`'s HUD section:

```tsx
        <p className="text-sky-100">
          Score: {snapshot.scoreBoard.score}
        </p>
        <p className="text-sky-100">
          Balls: {snapshot.scoreBoard.ballsRemaining}
        </p>
        {snapshot.scoreBoard.combo > 0 ? (
          <p className="text-amber-300">
            Combo x{snapshot.scoreBoard.comboMultiplier.toFixed(1)}
          </p>
        ) : null}
        {snapshot.scoreBoard.litTargets.length > 0 ? (
          <p className="text-emerald-300">
            Lit: {snapshot.scoreBoard.litTargets.join(", ")}
          </p>
        ) : null}
        {snapshot.lastPathEvent ? (
          <p className="mt-1 text-sky-200">
            Path: {snapshot.lastPathEvent.id}
          </p>
        ) : null}
```

- [ ] **Step 3: Add HUD assertions**

Add these assertions to `renders a playable canvas surface and HUD from the runtime snapshot`:

```ts
    expect(screen.getByText("Combo x1.5")).toBeDefined();
    expect(screen.getByText("Lit: plunger-lane-exit")).toBeDefined();
```

- [ ] **Step 4: Run canvas tests**

```bash
npm test -- __tests__/pinball-local-canvas.test.tsx
```

Expected: PASS.

- [ ] **Step 5: Commit canvas HUD work**

```bash
git add src/components/pinball-local-canvas.tsx __tests__/pinball-local-canvas.test.tsx
git commit -m "feat: update canvas HUD with combo and lit targets"
```

---

### Task 5: Full Verification And Manual Smoke Test

**Files:**
- Verify only unless a previous task exposed a defect.

- [ ] **Step 1: Run all tests**

```bash
npm test
```

Expected: PASS.

- [ ] **Step 2: Run lint**

```bash
npm run lint
```

Expected: PASS.

- [ ] **Step 3: Run typecheck**

```bash
npm run typecheck
```

Expected: PASS.

- [ ] **Step 4: Run production build**

```bash
npm run build
```

Expected: PASS.

- [ ] **Step 5: Run aggregate check**

```bash
npm run check
```

Expected: PASS.

- [ ] **Step 6: Start local preview for smoke test**

```bash
npm run dev
```

Expected: Next.js prints a local URL.

- [ ] **Step 7: Manual smoke test**

Open the local URL and verify:

```text
1. Press F2: game starts serving.
2. Hold and release Space: ball launches, trigger plunger-lane-exit, score increases by 1000, target is lit.
3. Try to hit left/right orbits: if ball enters orbit entry/return, Combo appears and multipliers apply.
4. Wait 3+ seconds without hitting orbits: Combo resets to 0.
5. Let ball drain: new ball starts, targets reset, Combo resets, score remains.
6. After game-over, press F2 again: score resets, everything starts fresh.
7. Z and / flippers still work correctly.
```

- [ ] **Step 8: Stop dev server**

Stop `npm run dev`.

- [ ] **Step 9: Confirm verification did not create uncommitted changes**

```bash
git status --short
```

Expected: no output.

---

## Self-Review

- Spec coverage:
  - 得分规则常量由 Task 1 覆盖。
  - ScoreBoard 扩展（combo、litTargets）由 Task 2 覆盖。
  - 引擎规则逻辑（路径事件 → 得分/Combo/目标灯）由 Task 3 覆盖。
  - Snapshot 扩展由 Task 2、Task 3 覆盖。
  - Canvas HUD 由 Task 4 覆盖。
  - 不退化验证由 Task 3 和 Task 5 覆盖。
- Completeness scan:
  - 本计划不包含未定内容或未定义步骤。
- Type consistency:
  - `ScoreBoardRenderSnapshot.combo`、`comboMultiplier`、`litTargets` 在 `types/core.ts`、`score-board.ts`、`pinball-engine.ts`、`PinballLocalCanvas` 中保持一致。
  - `litTargets` 在 ScoreBoard 内部是 Set<string>，在 snapshot 中转为 string[]。
- Constraint adherence:
  - UI/Canvas 仍然只读取 snapshot，不直接操作 Matter.js 或规则状态。
  - 所有规则判断只在 `PinballEngine` 中进行。

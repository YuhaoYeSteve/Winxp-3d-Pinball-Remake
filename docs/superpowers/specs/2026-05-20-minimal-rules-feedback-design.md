# Space Cadet 最小规则反馈闭环设计

## 目标

在已经完成的最小可玩闭环和基础球路物理基础上，增加最基本的规则反馈，让玩家能看到分数变化、combo 状态和简单目标灯，获得正反馈。

本阶段的核心体验是：

```text
Space 发射 -> 球经过 path trigger -> 得分变化 + combo 变化 + 目标灯点亮 -> HUD 更新展示 -> 玩家感知反馈
```

本阶段优先最小闭环，不追求完整 Space Cadet 规则复刻，也不引入新物理触发区或多媒体 polish。

## 范围

### 范围内

- **基于已有 path trigger 的得分规则**：
  - `plunger-lane-exit`：基础分。
  - `left-orbit-entry`/`right-orbit-entry`：轨道入口分。
  - `left-orbit-return`/`right-orbit-return`：轨道返回分。
  - 所有得分规则在 `space-cadet-tuning.ts` 中定义，避免硬编码在 engine 中。

- **Combo 系统**：
  - 连续完成相关 trigger（例如 left-orbit-entry → left-orbit-return 或 right-orbit-entry → right-orbit-return）时，combo 计数 +1。
  - 得分乘以 combo 系数（1.0x → 1.5x → 2.0x 封顶）。
  - 新球开始时 combo 重置为 0。
  - Combo 超时：在某个时间窗口内（例如 3 秒）没有相关 trigger，combo 重置为 0。

- **目标灯系统**：
  - 每个球路 trigger 有一个基础目标灯，触发过之后保持点亮。
  - 新球开始时所有目标灯重置为熄灭。
  - 可以简单用二进制位或枚举表示点亮状态。

- **扩展 ScoreBoard**：
  - 增加 `combo` 计数。
  - 增加点亮的目标灯集合/状态。
  - 得分仍然只加不减，drain/game-over 后保留。

- **扩展渲染 snapshot 与 HUD**：
  - snapshot 包含当前分数、combo、目标灯状态。
  - Canvas HUD 展示：分数、combo 数字、点亮的目标灯简单标记。

- **保持现有架构约束**：
  - UI/Canvas 仍然只读 snapshot，不直接操作 Matter.js body 或游戏状态。
  - 规则判断只在 `PinballEngine` 中，不分散到渲染或输入层。

### 范围外

- 不做完整 Space Cadet 任务规则、灯阵、skill shot、multiball、bonus 轮盘等复杂玩法。
- 不新增物理触发区（bumper、slingshot、弹出器、坡道触发器等）。
- 不做音效、灯光动画、粒子特效、HUD 动画 polish。
- 不新增输入。
- 不重做已有的可玩闭环或球路物理。

## 用户体验

玩家打开现有页面后仍然看到本地 Canvas 弹珠台运行时。

桌面端流程：

- 按 `F2` 开始游戏，球进入发射道待发状态，目标灯全灭，combo 0，分数不变。
- 按住并释放 `Space` 后，球触发 `plunger-lane-exit`，加基础分，该目标灯点亮。
- 球沿导流进入主台面，若触发 `left-orbit-entry`，加分，该目标灯点亮，combo +1。
- 若随后触发 `left-orbit-return`，加分并乘以当前 combo，该目标灯点亮，combo 继续保留或继续 +1。
- `Z` 和 `/` 仍然控制左右挡板。
- 新球开始时，目标灯重置，combo 重置，分数保留。
- game-over 后，分数保留，等待下一次 `F2` 重新开始。

移动端行为保持现状：仍以桌面体验为主，不在本阶段新增移动控制。

## 架构

### 规则常量

`space-cadet-tuning.ts` 新增规则相关常量：

- `scoring`：
  - `plungerLaneExit`：`plunger-lane-exit` 基础分。
  - `orbitEntry`：`left-orbit-entry`/`right-orbit-entry` 得分。
  - `orbitReturn`：`left-orbit-return`/`right-orbit-return` 得分。
- `combo`：
  - `maxMultiplier`：最大 combo 倍数（例如 2.0）。
  - `timeoutMs`：combo 超时窗口（例如 3000ms）。

### ScoreBoard 扩展

`score-board.ts` 扩展：

- 新增 `combo: number`：当前 combo 计数。
- 新增 `comboMultiplier: number`：当前 combo 倍数。
- 新增 `litTargets: Set<string>`：已点亮的目标 trigger ID 集合。
- 新增方法：
  - `addScore(points: number)`：加分。
  - `bumpCombo()`：combo +1，更新倍数。
  - `resetCombo()`：combo 归零。
  - `lightTarget(targetId: string)`：点亮目标灯。
  - `resetTargets()`：重置目标灯（新球时调用）。

### Pinball Engine 规则模块

`pinball-engine.ts` 新增规则处理：

- 维护：
  - `comboTimeoutAtMs: number | null`：combo 超时时间戳。
  - `lastComboTriggerKind: string | null`：用于判断连续 combo 的最后 trigger 类型。
- 路径事件处理：
  - 当 `lastPathEvent` 是新事件时：
    - 查找对应得分规则。
    - 应用 combo 倍数计算最终得分。
    - 调用 `scoreBoard.addScore()`。
    - 调用 `scoreBoard.lightTarget()`。
    - 判断是否符合 bumpCombo 条件，更新 combo 和超时。
- 物理推进时：
  - 检查 `comboTimeoutAtMs`，如果超时调用 `scoreBoard.resetCombo()`。
- 换球时：
  - 调用 `scoreBoard.resetTargets()` 和 `scoreBoard.resetCombo()`。
- game-over 时：
  - 保持分数，不重置。
  - 重置目标灯和 combo（下次 `F2` 重新开始时）。

### Snapshot 扩展

`types/core.ts` 和相关类型扩展：

```ts
// 在 ScoreBoardRenderSnapshot 中增加
export interface ScoreBoardRenderSnapshot {
  score: number;
  balls: number;
  ballsRemaining: number;
  combo: number;
  comboMultiplier: number;
  litTargets: string[]; // 点亮的 target ID 数组
}
```

### 渲染层扩展

`pinball-local-canvas.tsx` 扩展 HUD：

- 在现有分数/球数区域旁边增加：
  - Combo 显示：例如 `COMBO x2`。
  - 目标灯状态：例如用小方块或文字显示已点亮的 trigger。
- 不对规则做任何判断，只展示 snapshot 中的数据。

## 数据流

1. 玩家通过 `F2`、`Space`、`Z`、`/` 产生输入。
2. `KeyboardController` 将输入映射为语义 action。
3. `GameRuntimeStore` 将 action 转发给 `PinballEngine`。
4. `PinballEngine` 推进物理，检测 path trigger 事件，产生 `lastPathEvent`。
5. `PinballEngine` 规则模块：
   - 根据 `lastPathEvent` 查找得分规则。
   - 检查 combo 超时，更新 combo/倍数。
   - 调用 `scoreBoard.addScore()`、`lightTarget()`、`bumpCombo()`。
6. `PinballEngine` 输出包含更新后的 `scoreBoard`、`combo`、`litTargets` 的 snapshot。
7. `PinballLocalCanvas` 根据 snapshot 绘制 HUD：分数、combo、目标灯。

## 测试策略

### 规则常量测试

- 验证 `space-cadet-tuning.ts` 中新增得分、combo 常量存在。

### ScoreBoard 扩展测试

- `addScore()`：分数只增不减。
- `bumpCombo()`/`resetCombo()`：combo 计数和倍数正确变化。
- `lightTarget()`/`resetTargets()`：目标灯集合正确更新和重置。

### 引擎规则模块测试

- 触发单个 path trigger 时，得分正确增加，目标灯点亮。
- 连续触发相关 trigger 时，combo 增加，得分倍数应用。
- 超时后 combo 重置。
- 新球开始时，目标灯和 combo 重置，分数保留。
- game-over 时，分数保留，目标灯/combo 待下次重置。

### 渲染测试

- `PinballLocalCanvas` 可以接收包含 `combo`、`litTargets` 的 snapshot。
- 画布挂载和键盘输入测试保持通过。
- 不做像素级截图测试。

### 验证

本阶段完成前必须确认：

- game-core 相关测试通过。
- `npm run check` 通过。
- 手动桌面 smoke test 确认：
  - `F2` 可以开始游戏。
  - `Space` 发球后触发 `plunger-lane-exit`，分数增加，对应目标灯点亮。
  - 连续触发左右 orbit 时，combo 增加，得分按倍数计算。
  - 超时或新球开始时，combo 重置，目标灯重置，分数保留。
  - `Z` 和 `/` 控制挡板正常。
  - drain/game-over 逻辑不退化。

## 验收标准

- 基于已有 path trigger，有可配置的得分规则，且有测试覆盖。
- Combo 系统正常工作：连续触发相关 trigger 时倍数增加，超时或新球时重置。
- 目标灯系统正常工作：触发过的 trigger 保持点亮，新球时重置。
- `ScoreBoard` 正确维护分数、combo、目标灯状态。
- `PinballRenderSnapshot` 包含完整的规则状态，可供渲染使用。
- Canvas HUD 正确展示分数、combo、目标灯状态。
- UI/Canvas 仍然不直接操作 Matter.js body 或游戏状态。
- 现有最小可玩闭环和球路物理不退化。

## 风险与缓解

- **风险：combo 逻辑或超时判断太复杂，容易出错。**
  - 缓解：先用最简单的 combo 条件（只判断是否在超时窗口内连续触发 orbit 相关 trigger），不做复杂的序列匹配；combo 超时时间固定且可配置，方便测试。
- **风险：目标灯表示方式不便于扩展。**
  - 缓解：先用 `Set<string>` 记录点亮的 trigger ID，简单直接；需要更复杂灯阵时再重构。
- **风险：规则逻辑分散到多个地方。**
  - 缓解：所有得分、combo、目标灯规则判断都集中在 `PinballEngine` 中，`ScoreBoard` 只作为状态容器，不做规则判断。
- **风险：渲染层开始承载规则逻辑。**
  - 缓解：Canvas 只消费 snapshot；规则判断都留在 `PinballEngine` 和 `ScoreBoard`。

## 非目标

- 不追求完整 Space Cadet 规则复刻。
- 不引入新物理触发区。
- 不实现音效、灯光动画或 HUD 动画 polish。
- 不新增输入。
- 不重做已经可工作的架构。

# Space Cadet 基础球路物理设计

## 目标

在已经完成的最小可玩闭环基础上，升级桌台的基础球路，让球不再只是在简化桌面中随机下落，而是能形成更接近弹珠台的可预期路径。

本阶段的核心体验是：

```text
Space 发射 -> 球稳定离开发射道 -> 进入主台面 -> 沿导流墙或基础 orbit 回到底部 -> 挡板可再次击打
```

本阶段优先解决球路结构和物理可玩性，不追求完整 Space Cadet 桌台复刻，也不引入复杂坡道、多层桌面或完整任务规则。

## 范围

### 范围内

- 明确发射道出口结构：
  - 将当前发射道顶部导入主台面的逻辑整理成可命名、可测试的出口区域。
  - 为出口添加导流几何，减少球卡在 plunger lane 或异常回落的概率。
- 新增基础 orbit 球路：
  - 添加左右外圈导流墙或轨道边界。
  - 添加 orbit 入口和回落点，支持球从挡板区被击打后沿外圈回到主台面。
  - 当前只做 2D Matter.js 桌台结构，不做真实 3D 坡道。
- 新增球路触发区：
  - 为发射道出口、orbit 入口、orbit 回落点建立语义 trigger。
  - trigger 先用于调试、测试和 snapshot 输出，为后续得分、灯光、任务规则预留接口。
- 扩展渲染 snapshot：
  - 输出新增轨道、导流墙和 trigger 状态。
  - Canvas 可以用简单几何和高亮显示球路结构。
- 保持现有输入：
  - `F2` 开始。
  - `Space` 发射。
  - `Z` 控制左挡板。
  - `/` 控制右挡板。

### 范围外

- 不做完整 Space Cadet 桌台复刻。
- 不做多层桌面、真实 Ramp、传送坡道或复杂 Z 轴状态。
- 不做完整得分系统、任务规则、multiball、skill shot 或 bonus 结算。
- 不做音效、灯光动画、粒子特效或 HUD 动画 polish。
- 不新增移动端触控或手柄输入。

## 用户体验

玩家打开现有页面后仍然看到本地 Canvas 弹珠台运行时。

桌面端流程：

- 按 `F2` 开始游戏，球进入发射道待发状态。
- 按住并释放 `Space` 后，球从发射道稳定进入主台面。
- 球进入主台面后，会被新增导流墙和基础 orbit 引导，产生更明确的上行、回落、再击打路径。
- 按 `Z` 和 `/` 仍然控制左右挡板。
- 当球经过发射道出口、orbit 入口或回落点时，运行时可以在画面中显示简单高亮或调试标记。

移动端行为保持现状：仍以桌面体验为主，不在本阶段新增移动控制。

## 架构

### 桌台定义

`space-cadet-main-table.ts` 继续作为桌台语义定义入口。

新增内容：

- 发射道出口区域：
  - 出口位置。
  - 出口导流墙。
  - 出口 trigger 的语义 ID。
- 基础 orbit 几何：
  - 左右 orbit 的入口区域。
  - 左右外圈导流边界。
  - orbit 回落点。
- 球路 trigger 定义：
  - `plunger-lane-exit`。
  - `left-orbit-entry`。
  - `right-orbit-entry`。
  - `left-orbit-return`。
  - `right-orbit-return`。

这些定义应保持数据化，避免把具体坐标散落在 engine 或 renderer 中。

### Table Factory

`table-factory.ts` 根据桌台定义创建 Matter.js 物体。

职责：

- 创建新增导流墙和 orbit 边界的静态 body。
- 创建球路 trigger 的 sensor body。
- 将新增 body 注册到 `BodyRegistry`，并保留语义 ID。
- 输出可供渲染 snapshot 使用的静态几何描述。

React 或 Canvas 不应直接访问 Matter.js body。

### Pinball Engine

`pinball-engine.ts` 继续拥有物理世界和游戏规则解释权。

新增职责：

- 检测球进入发射道出口、orbit 入口和回落点。
- 记录最近一次球路事件，用于 snapshot、测试和后续规则扩展。
- 保持现有发球逻辑稳定：
  - serving 阶段继续锁定球在发射位。
  - 只有 plunger 被实际拉动后，释放才进入 playing。
  - playing 阶段由 Matter.js 推进球体。
- 保持 drain 处理逻辑不退化，非最终球 drain 后继续自动发下一球。

球路事件暂时不直接改变得分，只作为下一阶段规则系统的输入。

### Snapshot 与渲染

`PinballRenderSnapshot` 增加球路相关信息。

建议新增结构：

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

渲染层只做展示：

- 画出新增导流墙和基础 orbit 边界。
- 对最近触发的 trigger 做简单高亮。
- 不在 Canvas 中判断碰撞、不改变游戏状态。

## 数据流

1. 玩家通过 `F2`、`Space`、`Z`、`/` 产生输入。
2. `KeyboardController` 将输入映射为语义 action。
3. `GameRuntimeStore` 将 action 转发给 `PinballEngine`。
4. `PinballEngine` 根据 action 和 Matter.js 物理状态推进球体。
5. 球经过 sensor 时，engine 记录球路事件。
6. engine 输出包含球、挡板、静态几何、球路 trigger 和最近事件的 snapshot。
7. `PinballLocalCanvas` 根据 snapshot 绘制当前桌台。

## 测试策略

### 表定义测试

- 发射道出口定义存在，且位于 plunger lane 顶部附近。
- 左右 orbit 入口、边界和回落点定义存在。
- 所有球路 trigger 都有稳定语义 ID。
- 左右 orbit 的基础布局在视觉和坐标上保持大体对称。

### 工厂测试

- `buildTable()` 会创建新增导流墙和 orbit 边界。
- `buildTable()` 会创建 sensor body，并注册到 `BodyRegistry`。
- 新增静态几何会出现在 render snapshot 所需的数据中。

### 引擎测试

- 发球后球能从发射道出口进入主台面，不会回落到弹簧下方。
- 将球强制放置到发射道出口 sensor 时，engine 记录 `plunger-lane-exit` 事件。
- 将球强制放置到左右 orbit 入口或回落点时，engine 记录对应球路事件。
- drain 自动发下一球和 game-over 行为保持不变。

### 渲染测试

- `PinballLocalCanvas` 可以接收包含 path trigger 的 snapshot。
- 画布挂载和键盘输入测试保持通过。
- 不做像素级截图测试。

### 验证

本阶段完成前必须确认：

- game-core 相关测试通过。
- `npm run check` 通过。
- 手动桌面 smoke test 确认：
  - `F2` 可以开始游戏。
  - `Space` 发球后能稳定进入主台面。
  - `Z` 和 `/` 控制挡板正常。
  - 球可以沿新增导流或基础 orbit 形成回落路径。
  - drain 后球数推进逻辑不退化。

## 验收标准

- 发射道出口从隐式路由变成明确桌台结构，并有测试覆盖。
- 球发射后能稳定进入主台面，不会卡在发射道或掉到弹簧下方。
- 桌台存在可见的左右基础 orbit 或导流边界。
- 球路 trigger 能被 engine 检测并出现在 snapshot 中。
- Canvas 能展示新增球路结构和简单 trigger 高亮。
- React/UI 层仍然不直接操作 Matter.js body。
- 现有最小可玩闭环不退化。

## 风险与缓解

- **风险：物理调参导致球卡住或速度异常。**
  - 缓解：先用简单静态导流墙和较宽容的 trigger 区域，测试关注“能稳定进入/回落”，不追求真实桌台精度。
- **风险：orbit 范围过大导致实现变成完整桌台复刻。**
  - 缓解：只做基础外圈导流和入口/回落点，不做复杂机关、坡道或任务逻辑。
- **风险：事件系统和得分规则提前耦合。**
  - 缓解：本阶段球路事件只进入 snapshot 和测试，不直接改变 score。
- **风险：渲染层开始承载规则判断。**
  - 缓解：Canvas 只消费 snapshot；碰撞、sensor、事件记录都留在 `PinballEngine` 和物理层。

## 非目标

- 不追求像素级 Space Cadet 复刻。
- 不实现完整计分、任务或奖励规则。
- 不实现 Ramp、多层轨道或 3D 视觉效果。
- 不重写已经可工作的最小可玩闭环架构。

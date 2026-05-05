# Space Cadet Game Area Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个只包含 `Space Cadet` 游戏区的首页克隆版本，复刻标题区、黑色圆角游戏壳、页内可玩嵌入、全屏按钮和按键说明区。

**Architecture:** `src/app/page.tsx` 作为同步 Server Component 负责组装静态内容与组件树；`PinballGameShell` 和 `PinballEmbed` 作为 Client Components 处理 `iframe` 加载、移动端降级、错误兜底和全屏行为。视觉标记先沉淀到 `docs/research/`，再在 `layout.tsx`、`globals.css` 和组件中落地，避免靠猜样式实现。

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript strict, Tailwind CSS v4, `next/font/google`, Vitest, React Testing Library, Chrome DevTools MCP

---

## File Structure

- `docs/design-references/space-cadet-desktop-1440.png`
  - 桌面端整段截图，作为视觉比对基线
- `docs/design-references/space-cadet-mobile-390.png`
  - 移动端截图，重点记录 `Best on Desktop` 降级态
- `docs/research/PAGE_TOPOLOGY.md`
  - 游戏区的结构蓝图，只记录本次克隆范围
- `docs/research/BEHAVIORS.md`
  - 记录桌面嵌入、移动端提示卡、全屏入口和失败兜底行为
- `docs/research/components/pinball-hero.spec.md`
  - 标题区规格，含标签、标题、副标题样式
- `docs/research/components/pinball-game-shell.spec.md`
  - 黑色圆角壳体规格，含桌面/移动分支
- `docs/research/components/pinball-embed.spec.md`
  - `iframe`、加载态、失败态和备用链接规格
- `docs/research/components/pinball-controls.spec.md`
  - 按键说明区规格，含桌面三列布局
- `vitest.config.mts`
  - 单元测试配置，启用 `jsdom` 和 `@/*` 路径映射
- `package.json`
  - 添加 `test` 脚本与测试依赖
- `src/types/pinball.ts`
  - 页面内容、标签、按键项和移动端提示数据结构
- `src/lib/pinball-content.ts`
  - 静态页面数据，集中保存真实文案与嵌入地址
- `src/components/pinball-hero.tsx`
  - 标题区组件
- `src/components/pinball-controls.tsx`
  - 按键说明区组件
- `src/components/pinball-embed.tsx`
  - `iframe`、加载态、错误态和备用链接
- `src/components/pinball-game-shell.tsx`
  - 黑色圆角壳体、全屏入口、移动端降级提示卡
- `src/components/pinball-hero.test.tsx`
  - 标题区渲染测试
- `src/components/pinball-controls.test.tsx`
  - 按键说明区渲染测试
- `src/components/pinball-embed.test.tsx`
  - 嵌入区加载态与失败态测试
- `src/components/pinball-game-shell.test.tsx`
  - 移动端提示卡和全屏点击测试
- `__tests__/pinball-content.test.ts`
  - 静态数据测试
- `__tests__/page.test.tsx`
  - 首页总装测试
- `src/app/layout.tsx`
  - 根布局字体和 metadata
- `src/app/globals.css`
  - Pinball 专用颜色 token、阴影和基础背景
- `src/app/page.tsx`
  - 首页组装入口

## Source Facts To Preserve

- 桌面主标题文案：`3D Pinball: Space Cadet`
- 副标题文案：`The Windows pinball game bundled with Windows 95-XP, playable in your browser.`
- 标签文案：`Free`、`Play in Browser`
- 桌面嵌入地址：`https://online-pinball.com/games/pinball/SpaceCadetPinball.html`
- 桌面 `iframe` 壳体样式：黑底、`16px` 圆角、`0 25px 50px -12px` 阴影、桌面比例约 `4 / 3`
- 全屏按钮：右上角绝对定位，`8px 16px` 内边距，圆角 `8px`
- 标题字体：`Inter, system-ui, sans-serif`
- 标题尺寸：`36px / 40px`
- 副标题尺寸：`16px / 24px`
- 移动端默认不直接展示 `iframe`，而是显示 `Best on Desktop`、`Requires keyboard (Z, /, Space).`、`Try Anyway`、`Or connect a Bluetooth keyboard`
- 控制键列表：`Z`、`/`、`Space`、`X`、`.`、`Up Arrow`、`F2`、`F3`

### Task 1: Set Up Test Harness

**Files:**
- Create: `vitest.config.mts`
- Modify: `package.json`

- [ ] **Step 1: 运行现有测试命令，确认仓库还没有测试入口**

Run:

```bash
npm run test
```

Expected: 失败并输出 `Missing script: "test"`。

- [ ] **Step 2: 安装 Vitest 和 React Testing Library 依赖**

Run:

```bash
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom vite-tsconfig-paths
```

Expected: `added` 若干开发依赖，`package-lock.json` 更新。

- [ ] **Step 3: 修改 `package.json`，增加测试脚本**

Update `package.json` scripts 区块为：

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "typecheck": "tsc --noEmit",
    "test": "vitest --run",
    "check": "npm run lint && npm run typecheck && npm run build"
  }
}
```

- [ ] **Step 4: 创建 `vitest.config.mts`**

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    passWithNoTests: true,
    include: ["__tests__/**/*.test.ts", "__tests__/**/*.test.tsx", "src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
```

- [ ] **Step 5: 运行测试命令，确认测试基座可工作**

Run:

```bash
npm run test
```

Expected: 通过，并显示 `No test files found` 或 `0 passed` 的成功退出结果。

- [ ] **Step 6: 提交测试基座**

```bash
git add package.json package-lock.json vitest.config.mts
git commit -m "test: add vitest harness"
```

### Task 2: Capture Research Artifacts For The Game Area

**Files:**
- Create: `docs/design-references/space-cadet-desktop-1440.png`
- Create: `docs/design-references/space-cadet-mobile-390.png`
- Create: `docs/research/PAGE_TOPOLOGY.md`
- Create: `docs/research/BEHAVIORS.md`
- Create: `docs/research/components/pinball-hero.spec.md`
- Create: `docs/research/components/pinball-game-shell.spec.md`
- Create: `docs/research/components/pinball-embed.spec.md`
- Create: `docs/research/components/pinball-controls.spec.md`

- [ ] **Step 1: 用 Chrome MCP 记录桌面和移动截图**

使用浏览器工具，不使用 shell。目标文件名固定为：

```text
docs/design-references/space-cadet-desktop-1440.png
docs/design-references/space-cadet-mobile-390.png
```

截图范围只需要覆盖标题区到控制说明区，不必包含整页其余区域。

- [ ] **Step 2: 写入 `docs/research/PAGE_TOPOLOGY.md`**

```md
# Space Cadet Game Area Topology

## Scope
- Clone only the visible game area inside `main`
- Exclude site header, about section, tips, related guides, sidebar, and footer

## Section Order
1. Label row: `Free`, `Play in Browser`
2. Title block: `3D Pinball: Space Cadet`
3. Subtitle block
4. Desktop game shell: black rounded container with embedded iframe and fullscreen button
5. Mobile fallback card: `Best on Desktop` + `Try Anyway`
6. Controls section

## Layout Facts
- Outer content wrapper is centered with max width close to Tailwind `max-w-6xl`
- Desktop shell is hidden on small screens
- Mobile fallback card is shown when the shell is hidden
- Fullscreen control is absolutely positioned inside the shell

## Interaction Model
- Labels and hero are static
- Desktop shell is interactive through iframe focus and fullscreen button
- Mobile card is click-driven through `Try Anyway`
- Controls section is static
```

- [ ] **Step 3: 写入 `docs/research/BEHAVIORS.md`**

```md
# Space Cadet Game Area Behaviors

## Desktop
- The embedded game is visible immediately
- The iframe source is `https://online-pinball.com/games/pinball/SpaceCadetPinball.html`
- The fullscreen button sits in the top-right corner of the shell
- The shell keeps a fixed aspect ratio close to `4 / 3`

## Mobile
- The desktop shell is hidden with a small-screen utility class
- A warning card replaces the shell by default
- The warning card text is:
  - `Best on Desktop`
  - `Requires keyboard (Z, /, Space).`
  - `Try Anyway`
  - `Or connect a Bluetooth keyboard`
- Clicking `Try Anyway` should reveal the embedded game in our clone

## Error Handling
- If the iframe fails in our clone, show a visible fallback panel
- The fallback panel must include a direct `Open in new tab` link

## Controls
- Render eight control entries:
  - `Z` → `Left Flipper`
  - `/` → `Right Flipper`
  - `Space` → `Launch Ball / Plunger`
  - `X` → `Nudge Left`
  - `.` → `Nudge Right`
  - `Up Arrow` → `Nudge Up`
  - `F2` → `New Game`
  - `F3` → `Pause`
```

- [ ] **Step 4: 写入标题区规格 `docs/research/components/pinball-hero.spec.md`**

```md
# PinballHero Specification

## Overview
- Target file: `src/components/pinball-hero.tsx`
- Interaction model: static

## Exact Content
- Labels: `Free`, `Play in Browser`
- Title: `3D Pinball: Space Cadet`
- Subtitle: `The Windows pinball game bundled with Windows 95-XP, playable in your browser.`

## Computed Styles

### Title
- font-family: `Inter, system-ui, sans-serif`
- font-size: `36px`
- font-weight: `700`
- line-height: `40px`
- color: `rgb(255, 255, 255)`
- margin-bottom: `8px`

### Subtitle
- font-family: `Inter, system-ui, sans-serif`
- font-size: `16px`
- font-weight: `400`
- line-height: `24px`
- color: `rgba(255, 255, 255, 0.6)`

### Labels
- font-size: `14px`
- font-weight: `500`
- line-height: `20px`
- border-radius: `4px`
- padding: `2px 8px`

### Label Colors
- `Free`: foreground `oklch(0.792 0.209 151.711)`, background `oklab(0.723 -0.18885 0.110891 / 0.2)`
- `Play in Browser`: foreground `rgb(192, 132, 252)`, background `oklab(0.626834 0.129728 -0.192994 / 0.2)`
```

- [ ] **Step 5: 写入游戏壳规格 `docs/research/components/pinball-game-shell.spec.md`**

```md
# PinballGameShell Specification

## Overview
- Target file: `src/components/pinball-game-shell.tsx`
- Interaction model: click-driven on fullscreen and mobile fallback

## Desktop Shell
- background: `rgb(0, 0, 0)`
- border-radius: `16px`
- overflow: `hidden`
- shadow: `0 25px 50px -12px oklab(0.380736 0.0952462 -0.136054 / 0.2)`
- margin-bottom: `32px`
- aspect ratio: desktop `4 / 3`

## Fullscreen Button
- position: `absolute`
- top: `16px`
- right: `16px`
- display: `flex`
- padding: `8px 16px`
- border-radius: `8px`
- background: `rgba(0, 0, 0, 0.8)`
- color: `rgb(255, 255, 255)`
- font-size: `14px`
- font-weight: `500`

## Mobile Fallback
- Heading: `Best on Desktop`
- Body: `Requires keyboard (Z, /, Space).`
- CTA: `Try Anyway`
- Hint: `Or connect a Bluetooth keyboard`
```

- [ ] **Step 6: 写入嵌入规格 `docs/research/components/pinball-embed.spec.md`**

```md
# PinballEmbed Specification

## Overview
- Target file: `src/components/pinball-embed.tsx`
- Interaction model: load/error state

## Iframe
- src: `https://online-pinball.com/games/pinball/SpaceCadetPinball.html`
- title: `Play 3D Pinball: Space Cadet`
- width: `100%`
- height: `100%`
- border: `0`

## Loading State
- Keep shell height stable
- Show centered loading message before `onLoad`

## Error State
- Replace the iframe with a fallback panel
- Show a direct link to open the same URL in a new tab
```

- [ ] **Step 7: 写入控制区规格 `docs/research/components/pinball-controls.spec.md`**

```md
# PinballControls Specification

## Overview
- Target file: `src/components/pinball-controls.tsx`
- Interaction model: static

## Heading
- text: `Controls`
- font-size: `20px`
- font-weight: `700`
- line-height: `28px`
- color: `rgb(255, 255, 255)`
- margin-bottom: `16px`

## Layout
- desktop display: `grid`
- desktop columns: `3`
- gap: `16px`

## Entries
- `Z` / `Left Flipper`
- `/` / `Right Flipper`
- `Space` / `Launch Ball / Plunger`
- `X` / `Nudge Left`
- `.` / `Nudge Right`
- `Up Arrow` / `Nudge Up`
- `F2` / `New Game`
- `F3` / `Pause`
```

- [ ] **Step 8: 提交研究文档**

```bash
git add docs/design-references/space-cadet-desktop-1440.png docs/design-references/space-cadet-mobile-390.png docs/research/PAGE_TOPOLOGY.md docs/research/BEHAVIORS.md docs/research/components/pinball-hero.spec.md docs/research/components/pinball-game-shell.spec.md docs/research/components/pinball-embed.spec.md docs/research/components/pinball-controls.spec.md
git commit -m "docs: capture space cadet game area research"
```

### Task 3: Create Typed Static Content And Theme Tokens

**Files:**
- Create: `src/types/pinball.ts`
- Create: `src/lib/pinball-content.ts`
- Test: `__tests__/pinball-content.test.ts`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`

- [ ] **Step 1: 先写失败测试，锁定静态数据结构**

Create `__tests__/pinball-content.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { pinballPageContent } from "@/lib/pinball-content";

describe("pinballPageContent", () => {
  it("uses the real title, subtitle, and embed source", () => {
    expect(pinballPageContent.title).toBe("3D Pinball: Space Cadet");
    expect(pinballPageContent.subtitle).toBe(
      "The Windows pinball game bundled with Windows 95-XP, playable in your browser."
    );
    expect(pinballPageContent.embedSrc).toBe(
      "https://online-pinball.com/games/pinball/SpaceCadetPinball.html"
    );
  });

  it("contains the full control list", () => {
    expect(pinballPageContent.controlItems).toHaveLength(8);
    expect(pinballPageContent.controlItems[0]).toEqual({
      keyLabel: "Z",
      action: "Left Flipper",
    });
    expect(pinballPageContent.controlItems[7]).toEqual({
      keyLabel: "F3",
      action: "Pause",
    });
  });
});
```

- [ ] **Step 2: 运行测试，确认因为模块不存在而失败**

Run:

```bash
npm run test -- __tests__/pinball-content.test.ts
```

Expected: 失败，并提示无法解析 `@/lib/pinball-content`。

- [ ] **Step 3: 创建 `src/types/pinball.ts`**

```ts
export type PinballLabelTone = "success" | "accent";

export interface PinballLabel {
  text: string;
  tone: PinballLabelTone;
}

export interface PinballControlItem {
  keyLabel: string;
  action: string;
}

export interface PinballMobileFallback {
  title: string;
  description: string;
  ctaLabel: string;
  hint: string;
}

export interface PinballPageContent {
  title: string;
  subtitle: string;
  labels: PinballLabel[];
  embedSrc: string;
  embedTitle: string;
  controlsHeading: string;
  controlItems: PinballControlItem[];
  mobileFallback: PinballMobileFallback;
}
```

- [ ] **Step 4: 创建 `src/lib/pinball-content.ts`**

```ts
import type { PinballPageContent } from "@/types/pinball";

export const pinballPageContent: PinballPageContent = {
  title: "3D Pinball: Space Cadet",
  subtitle: "The Windows pinball game bundled with Windows 95-XP, playable in your browser.",
  labels: [
    { text: "Free", tone: "success" },
    { text: "Play in Browser", tone: "accent" },
  ],
  embedSrc: "https://online-pinball.com/games/pinball/SpaceCadetPinball.html",
  embedTitle: "Play 3D Pinball: Space Cadet",
  controlsHeading: "Controls",
  controlItems: [
    { keyLabel: "Z", action: "Left Flipper" },
    { keyLabel: "/", action: "Right Flipper" },
    { keyLabel: "Space", action: "Launch Ball / Plunger" },
    { keyLabel: "X", action: "Nudge Left" },
    { keyLabel: ".", action: "Nudge Right" },
    { keyLabel: "Up Arrow", action: "Nudge Up" },
    { keyLabel: "F2", action: "New Game" },
    { keyLabel: "F3", action: "Pause" },
  ],
  mobileFallback: {
    title: "Best on Desktop",
    description: "Requires keyboard (Z, /, Space).",
    ctaLabel: "Try Anyway",
    hint: "Or connect a Bluetooth keyboard",
  },
};
```

- [ ] **Step 5: 更新 `src/app/layout.tsx` 的字体和 metadata**

Replace `src/app/layout.tsx` with:

```tsx
import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "3D Pinball: Space Cadet",
  description: "The Windows pinball game bundled with Windows 95-XP, playable in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 6: 在 `src/app/globals.css` 中加入 Pinball 主题 token**

Keep the existing shadcn structure, but change the font variable and add the custom tokens:

```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: "Inter", "Inter Fallback", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "Geist Mono", "Geist Mono Fallback", ui-monospace, monospace;
  --font-heading: var(--font-sans);
  --color-pinball-shell: var(--pinball-shell);
  --color-pinball-chip-success: var(--pinball-chip-success);
  --color-pinball-chip-success-foreground: var(--pinball-chip-success-foreground);
  --color-pinball-chip-accent: var(--pinball-chip-accent);
  --color-pinball-chip-accent-foreground: var(--pinball-chip-accent-foreground);
}

:root {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --pinball-shell: rgb(0 0 0);
  --pinball-chip-success: oklab(0.723 -0.18885 0.110891 / 0.2);
  --pinball-chip-success-foreground: oklch(0.792 0.209 151.711);
  --pinball-chip-accent: oklab(0.626834 0.129728 -0.192994 / 0.2);
  --pinball-chip-accent-foreground: rgb(192 132 252);
  --pinball-shell-shadow: 0 25px 50px -12px oklab(0.380736 0.0952462 -0.136054 / 0.2);
}

@layer base {
  body {
    @apply bg-background text-foreground;
    background-image:
      radial-gradient(circle at top, rgb(39 39 42 / 0.55), transparent 36%),
      linear-gradient(180deg, rgb(24 24 27), rgb(9 9 11));
  }
}
```

- [ ] **Step 7: 重新运行数据测试和类型检查**

Run:

```bash
npm run test -- __tests__/pinball-content.test.ts
npm run typecheck
```

Expected: 两条命令都成功。

- [ ] **Step 8: 提交类型与主题基础**

```bash
git add __tests__/pinball-content.test.ts src/types/pinball.ts src/lib/pinball-content.ts src/app/layout.tsx src/app/globals.css
git commit -m "feat: add pinball content model and theme"
```

### Task 4: Build And Test The Static Hero And Controls Sections

**Files:**
- Create: `src/components/pinball-hero.tsx`
- Create: `src/components/pinball-controls.tsx`
- Test: `src/components/pinball-hero.test.tsx`
- Test: `src/components/pinball-controls.test.tsx`

- [ ] **Step 1: 先写标题区失败测试**

Create `src/components/pinball-hero.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PinballHero } from "@/components/pinball-hero";
import { pinballPageContent } from "@/lib/pinball-content";

describe("PinballHero", () => {
  it("renders labels, title, and subtitle", () => {
    render(
      <PinballHero
        labels={pinballPageContent.labels}
        title={pinballPageContent.title}
        subtitle={pinballPageContent.subtitle}
      />
    );

    expect(screen.getByText("Free")).toBeDefined();
    expect(screen.getByText("Play in Browser")).toBeDefined();
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "3D Pinball: Space Cadet",
      })
    ).toBeDefined();
    expect(
      screen.getByText(
        "The Windows pinball game bundled with Windows 95-XP, playable in your browser."
      )
    ).toBeDefined();
  });
});
```

- [ ] **Step 2: 写控制区失败测试**

Create `src/components/pinball-controls.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PinballControls } from "@/components/pinball-controls";
import { pinballPageContent } from "@/lib/pinball-content";

describe("PinballControls", () => {
  it("renders the controls heading and every control pair", () => {
    render(
      <PinballControls
        heading={pinballPageContent.controlsHeading}
        items={pinballPageContent.controlItems}
      />
    );

    expect(screen.getByRole("heading", { level: 2, name: "Controls" })).toBeDefined();
    expect(screen.getByText("Z")).toBeDefined();
    expect(screen.getByText("Left Flipper")).toBeDefined();
    expect(screen.getByText("F3")).toBeDefined();
    expect(screen.getByText("Pause")).toBeDefined();
  });
});
```

- [ ] **Step 3: 运行两个测试，确认因为组件不存在而失败**

Run:

```bash
npm run test -- src/components/pinball-hero.test.tsx src/components/pinball-controls.test.tsx
```

Expected: 失败，并提示找不到 `pinball-hero` 和 `pinball-controls` 模块。

- [ ] **Step 4: 实现 `src/components/pinball-hero.tsx`**

```tsx
import type { PinballLabel } from "@/types/pinball";
import { cn } from "@/lib/utils";

interface PinballHeroProps {
  labels: PinballLabel[];
  title: string;
  subtitle: string;
}

const toneClassNames: Record<PinballLabel["tone"], string> = {
  success: "bg-[var(--pinball-chip-success)] text-[var(--pinball-chip-success-foreground)]",
  accent: "bg-[var(--pinball-chip-accent)] text-[var(--pinball-chip-accent-foreground)]",
};

export function PinballHero({ labels, title, subtitle }: PinballHeroProps) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap gap-2">
        {labels.map((label) => (
          <span
            key={label.text}
            className={cn(
              "rounded-[4px] px-2 py-[2px] text-[14px] font-medium leading-[20px]",
              toneClassNames[label.tone]
            )}
          >
            {label.text}
          </span>
        ))}
      </div>

      <h1 className="mb-2 max-w-3xl text-[36px] font-bold leading-[40px] text-white">
        {title}
      </h1>

      <p className="max-w-3xl text-[16px] font-normal leading-[24px] text-white/60">
        {subtitle}
      </p>
    </section>
  );
}
```

- [ ] **Step 5: 实现 `src/components/pinball-controls.tsx`**

```tsx
import type { PinballControlItem } from "@/types/pinball";

interface PinballControlsProps {
  heading: string;
  items: PinballControlItem[];
}

export function PinballControls({ heading, items }: PinballControlsProps) {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
      <h2 className="mb-4 text-[20px] font-bold leading-[28px] text-white">
        {heading}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div
            key={`${item.keyLabel}-${item.action}`}
            className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3"
          >
            <div className="mb-1 text-sm font-semibold uppercase tracking-[0.08em] text-white/85">
              {item.keyLabel}
            </div>
            <div className="text-sm leading-6 text-white/65">{item.action}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
```

- [ ] **Step 6: 重新运行组件测试**

Run:

```bash
npm run test -- src/components/pinball-hero.test.tsx src/components/pinball-controls.test.tsx
```

Expected: 两个测试都通过。

- [ ] **Step 7: 提交静态区组件**

```bash
git add src/components/pinball-hero.tsx src/components/pinball-controls.tsx src/components/pinball-hero.test.tsx src/components/pinball-controls.test.tsx
git commit -m "feat: add pinball hero and controls"
```

### Task 5: Build And Test The Interactive Embed Shell

**Files:**
- Create: `src/components/pinball-embed.tsx`
- Create: `src/components/pinball-game-shell.tsx`
- Test: `src/components/pinball-embed.test.tsx`
- Test: `src/components/pinball-game-shell.test.tsx`

- [ ] **Step 1: 先写嵌入区失败测试**

Create `src/components/pinball-embed.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PinballEmbed } from "@/components/pinball-embed";

describe("PinballEmbed", () => {
  it("shows a loading message until the iframe loads", () => {
    const onLoad = vi.fn();
    const onError = vi.fn();

    render(
      <PinballEmbed
        src="https://online-pinball.com/games/pinball/SpaceCadetPinball.html"
        title="Play 3D Pinball: Space Cadet"
        isLoading={true}
        hasError={false}
        onLoad={onLoad}
        onError={onError}
      />
    );

    expect(screen.getByText("正在加载游戏...")).toBeDefined();
    fireEvent.load(screen.getByTitle("Play 3D Pinball: Space Cadet"));
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it("shows a fallback link when the iframe fails", () => {
    render(
      <PinballEmbed
        src="https://online-pinball.com/games/pinball/SpaceCadetPinball.html"
        title="Play 3D Pinball: Space Cadet"
        isLoading={false}
        hasError={true}
        onLoad={vi.fn()}
        onError={vi.fn()}
      />
    );

    expect(screen.getByText("游戏暂时无法在当前页面加载。")).toBeDefined();
    expect(screen.getByRole("link", { name: "在新标签页打开" })).toBeDefined();
  });
});
```

- [ ] **Step 2: 写游戏壳失败测试**

Create `src/components/pinball-game-shell.test.tsx`:

```tsx
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PinballGameShell } from "@/components/pinball-game-shell";
import { pinballPageContent } from "@/lib/pinball-content";

describe("PinballGameShell", () => {
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });
  });

  it("renders the mobile fallback copy", () => {
    render(
      <PinballGameShell
        embedSrc={pinballPageContent.embedSrc}
        embedTitle={pinballPageContent.embedTitle}
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    expect(screen.getByText("Best on Desktop")).toBeDefined();
    expect(screen.getByText("Requires keyboard (Z, /, Space).")).toBeDefined();
    expect(screen.getByRole("button", { name: "Try Anyway" })).toBeDefined();
  });

  it("requests fullscreen when the fullscreen button is clicked", () => {
    render(
      <PinballGameShell
        embedSrc={pinballPageContent.embedSrc}
        embedTitle={pinballPageContent.embedTitle}
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));
    expect(HTMLElement.prototype.requestFullscreen).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 3: 运行交互组件测试，确认因组件缺失而失败**

Run:

```bash
npm run test -- src/components/pinball-embed.test.tsx src/components/pinball-game-shell.test.tsx
```

Expected: 失败，并提示找不到两个组件模块。

- [ ] **Step 4: 实现 `src/components/pinball-embed.tsx`**

```tsx
"use client";

interface PinballEmbedProps {
  src: string;
  title: string;
  isLoading: boolean;
  hasError: boolean;
  onLoad: () => void;
  onError: () => void;
}

export function PinballEmbed({
  src,
  title,
  isLoading,
  hasError,
  onLoad,
  onError,
}: PinballEmbedProps) {
  if (hasError) {
    return (
      <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-4 bg-black px-6 text-center text-white">
        <p className="text-lg font-semibold">游戏暂时无法在当前页面加载。</p>
        <p className="max-w-md text-sm leading-6 text-white/65">
          你仍然可以通过新标签页打开原始游戏页面继续游玩。
        </p>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black"
        >
          在新标签页打开
        </a>
      </div>
    );
  }

  return (
    <div className="relative aspect-[4/3] w-full bg-black">
      {isLoading ? (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black text-sm font-medium text-white/70">
          正在加载游戏...
        </div>
      ) : null}

      <iframe
        src={src}
        title={title}
        className="absolute inset-0 block h-full w-full border-0"
        allow="fullscreen"
        onLoad={onLoad}
        onError={onError}
      />
    </div>
  );
}
```

- [ ] **Step 5: 实现 `src/components/pinball-game-shell.tsx`**

```tsx
"use client";

import { useCallback, useRef, useState } from "react";
import type { PinballMobileFallback } from "@/types/pinball";
import { PinballEmbed } from "@/components/pinball-embed";

interface PinballGameShellProps {
  embedSrc: string;
  embedTitle: string;
  mobileFallback: PinballMobileFallback;
}

export function PinballGameShell({
  embedSrc,
  embedTitle,
  mobileFallback,
}: PinballGameShellProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [showMobileEmbed, setShowMobileEmbed] = useState(false);

  const handleLoad = useCallback(() => {
    setIsLoading(false);
    setHasError(false);
  }, []);

  const handleError = useCallback(() => {
    setIsLoading(false);
    setHasError(true);
  }, []);

  const handleFullscreen = useCallback(async () => {
    if (!shellRef.current?.requestFullscreen) {
      return;
    }

    try {
      await shellRef.current.requestFullscreen();
    } catch {
      return;
    }
  }, []);

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div
        ref={shellRef}
        className="relative mb-8 hidden overflow-hidden rounded-2xl bg-[var(--pinball-shell)] shadow-[var(--pinball-shell-shadow)] sm:block"
      >
        <div className="absolute right-4 top-4 z-10 flex gap-2">
          <button
            type="button"
            onClick={handleFullscreen}
            className="rounded-[8px] bg-black/80 px-4 py-2 text-[14px] font-medium text-white"
          >
            Fullscreen
          </button>
        </div>

        <PinballEmbed
          src={embedSrc}
          title={embedTitle}
          isLoading={isLoading}
          hasError={hasError}
          onLoad={handleLoad}
          onError={handleError}
        />
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-white sm:hidden">
        {showMobileEmbed ? (
          <div ref={shellRef} className="overflow-hidden rounded-2xl bg-black">
            <PinballEmbed
              src={embedSrc}
              title={embedTitle}
              isLoading={isLoading}
              hasError={hasError}
              onLoad={handleLoad}
              onError={handleError}
            />
          </div>
        ) : (
          <>
            <h2 className="mb-2 text-[20px] font-bold leading-[28px]">
              {mobileFallback.title}
            </h2>
            <p className="mb-4 text-sm leading-6 text-white/70">
              {mobileFallback.description}
            </p>
            <button
              type="button"
              onClick={() => setShowMobileEmbed(true)}
              className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-black"
            >
              {mobileFallback.ctaLabel}
            </button>
            <p className="mt-3 text-xs leading-5 text-white/55">
              {mobileFallback.hint}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
```

- [ ] **Step 6: 运行交互组件测试**

Run:

```bash
npm run test -- src/components/pinball-embed.test.tsx src/components/pinball-game-shell.test.tsx
```

Expected: 两个测试都通过。

- [ ] **Step 7: 提交交互游戏壳**

```bash
git add src/components/pinball-embed.tsx src/components/pinball-game-shell.tsx src/components/pinball-embed.test.tsx src/components/pinball-game-shell.test.tsx
git commit -m "feat: add pinball embed shell"
```

### Task 6: Assemble The Page And Run Full Verification

**Files:**
- Modify: `src/app/page.tsx`
- Test: `__tests__/page.test.tsx`

- [ ] **Step 1: 先写首页失败测试**

Create `__tests__/page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "@/app/page";

describe("Home page", () => {
  it("renders the game area clone", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "3D Pinball: Space Cadet",
      })
    ).toBeDefined();

    expect(screen.getByRole("button", { name: "Fullscreen" })).toBeDefined();
    expect(screen.getByRole("heading", { level: 2, name: "Controls" })).toBeDefined();
    expect(screen.getByText("Left Flipper")).toBeDefined();
  });
});
```

- [ ] **Step 2: 运行首页测试，确认当前占位页不满足预期**

Run:

```bash
npm run test -- __tests__/page.test.tsx
```

Expected: 失败，因为当前首页只显示模板提示文字。

- [ ] **Step 3: 用真实组件替换 `src/app/page.tsx`**

Replace `src/app/page.tsx` with:

```tsx
import { pinballPageContent } from "@/lib/pinball-content";
import { PinballControls } from "@/components/pinball-controls";
import { PinballGameShell } from "@/components/pinball-game-shell";
import { PinballHero } from "@/components/pinball-hero";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col pb-8">
      <PinballHero
        labels={pinballPageContent.labels}
        title={pinballPageContent.title}
        subtitle={pinballPageContent.subtitle}
      />

      <PinballGameShell
        embedSrc={pinballPageContent.embedSrc}
        embedTitle={pinballPageContent.embedTitle}
        mobileFallback={pinballPageContent.mobileFallback}
      />

      <PinballControls
        heading={pinballPageContent.controlsHeading}
        items={pinballPageContent.controlItems}
      />
    </main>
  );
}
```

- [ ] **Step 4: 运行完整验证**

Run:

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```

Expected:
- `npm run test` 通过全部测试
- `npm run typecheck` 无 TypeScript 错误
- `npm run lint` 无 ESLint 错误
- `npm run build` 成功产出生产构建

- [ ] **Step 5: 用浏览器做最终视觉核对**

核对清单：

```text
1. 桌面端显示 `Free` / `Play in Browser`
2. 标题为 36px 粗体，副标题在标题下方
3. 黑色圆角壳体位于游戏区中心
4. 壳体右上角有 `Fullscreen` 按钮
5. 控制区显示 8 个按键项
6. 移动端先显示 `Best on Desktop`，点击 `Try Anyway` 后再展示游戏
7. 失败态出现时有 `在新标签页打开` 链接
```

- [ ] **Step 6: 提交总装页面**

```bash
git add src/app/page.tsx __tests__/page.test.tsx
git commit -m "feat: assemble space cadet game area page"
```

## Self-Review

- **Spec coverage:** 设计文档里的 3 个核心部分都已有对应任务：
  - 页面结构 → Task 4、Task 5、Task 6
  - 交互与异常处理 → Task 5、Task 6
  - 数据组织与边界 → Task 2、Task 3
- **Placeholder scan:** 本计划没有使用 `TODO`、`TBD`、`implement later` 或“参考上一个任务”这类占位写法。
- **Type consistency:** `PinballPageContent`、`PinballLabel`、`PinballControlItem`、`PinballMobileFallback` 的命名在后续组件和测试中保持一致。

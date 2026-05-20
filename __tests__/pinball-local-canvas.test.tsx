import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PinballLocalCanvas } from "@/components/pinball-local-canvas";
import type { PinballRenderSnapshot } from "@/game/engine/pinball-engine";
import type { GameRuntimeStore } from "@/game/render/game-runtime-store";

const originalDevicePixelRatio = window.devicePixelRatio;

const snapshot: PinballRenderSnapshot = {
  game: { phase: "ready", score: 0, ballsRemaining: 3, currentBall: 0 },
  table: { id: "main-table", width: 1000, height: 1400 },
  staticBodies: [
    {
      id: "top-wall",
      kind: "wall",
      x: 500,
      y: 0,
      width: 1000,
      height: 32,
    },
  ],
  flippers: [
    {
      id: "left-flipper",
      side: "left",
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
  scoreBoard: {
    score: 0,
    balls: 0,
    ballsRemaining: 3,
    combo: 0,
    comboMultiplier: 1.0,
    litTargets: [],
  },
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

function createCanvasContextDouble(): CanvasRenderingContext2D {
  return {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    restore: vi.fn(),
    rotate: vi.fn(),
    save: vi.fn(),
    setTransform: vi.fn(),
    strokeRect: vi.fn(),
    translate: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

describe("PinballLocalCanvas", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      value: originalDevicePixelRatio,
    });
  });

  it("renders a playable canvas surface and HUD from the runtime snapshot", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    render(<PinballLocalCanvas runtime={createRuntimeDouble()} />);

    expect(screen.getByTestId("pinball-local-runtime")).toBeDefined();
    expect(screen.getByTestId("pinball-playfield-canvas")).toBeInstanceOf(
      HTMLCanvasElement
    );
    expect(screen.getByText("Phase: ready")).toBeDefined();
    expect(screen.getByText("Ball 0 · 3 lives queued")).toBeDefined();
    expect(screen.getByText("Path: plunger-lane-exit")).toBeDefined();
  });

  it("sizes the backing store from the rendered container and draws the snapshot", () => {
    const context = createCanvasContextDouble();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      bottom: 600,
      height: 600,
      left: 0,
      right: 800,
      top: 0,
      width: 800,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    Object.defineProperty(window, "devicePixelRatio", {
      configurable: true,
      value: 2,
    });

    render(<PinballLocalCanvas runtime={createRuntimeDouble()} />);

    const canvas = screen.getByTestId(
      "pinball-playfield-canvas"
    ) as HTMLCanvasElement;
    expect(canvas.width).toBe(1600);
    expect(canvas.height).toBe(1200);
    expect(context.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(context.clearRect).toHaveBeenCalledWith(0, 0, 800, 600);
    expect(context.fillRect).toHaveBeenCalled();
    expect(context.strokeRect).toHaveBeenCalledWith(
      expect.any(Number),
      0,
      expect.any(Number),
      600
    );
    const triggerScale = 600 / snapshot.table.height;
    const triggerOffsetX =
      (800 - snapshot.table.width * triggerScale) / 2;
    const trigger = snapshot.pathTriggers[0];
    const triggerStrokeCalls = vi.mocked(context.strokeRect).mock.calls;
    const hasTriggerStroke = triggerStrokeCalls.some(([x, y, width, height]) =>
      [
        [x, triggerOffsetX + trigger.x * triggerScale],
        [y, trigger.y * triggerScale],
        [width, trigger.width * triggerScale],
        [height, trigger.height * triggerScale],
      ].every(([actual, expected]) => Math.abs(actual - expected) < 0.00001)
    );

    expect(hasTriggerStroke).toBe(true);
  });

  it("focuses the runtime surface on mount so real keyboard input dispatches", () => {
    const runtime = createRuntimeDouble();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    render(<PinballLocalCanvas runtime={runtime} />);

    expect(document.activeElement).toBe(screen.getByTestId("pinball-local-runtime"));
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "F2",
    });

    expect(runtime.dispatch).toHaveBeenCalledWith("startGame");
  });

  it("refocuses the runtime surface on pointer down before keyboard dispatch", () => {
    const runtime = createRuntimeDouble();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    render(
      <>
        <button type="button">Outside control</button>
        <PinballLocalCanvas runtime={runtime} />
      </>
    );

    screen.getByRole("button", { name: "Outside control" }).focus();
    expect(document.activeElement).not.toBe(
      screen.getByTestId("pinball-local-runtime")
    );

    fireEvent.pointerDown(screen.getByTestId("pinball-local-runtime"));
    expect(document.activeElement).toBe(screen.getByTestId("pinball-local-runtime"));

    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: " ",
    });

    expect(runtime.dispatch).toHaveBeenCalledWith("plungerPullStart");
  });
});

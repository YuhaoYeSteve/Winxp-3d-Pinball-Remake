import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PinballLocalCanvas } from "@/components/pinball-local-canvas";
import type { PinballRenderSnapshot } from "@/game/engine/pinball-engine";
import type { GameRuntimeStore } from "@/game/render/game-runtime-store";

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
  afterEach(() => {
    vi.restoreAllMocks();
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
  });

  it("dispatches semantic keyboard controls from the runtime surface", () => {
    const runtime = createRuntimeDouble();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    render(<PinballLocalCanvas runtime={runtime} />);

    fireEvent.keyDown(screen.getByTestId("pinball-local-runtime"), {
      key: "F2",
    });

    expect(runtime.dispatch).toHaveBeenCalledWith("startGame");
  });
});

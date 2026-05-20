import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PinballGameShell } from "@/components/pinball-game-shell";
import type { PinballRenderSnapshot } from "@/game/engine/pinball-engine";
import * as gameRuntimeStoreModule from "@/game/render/game-runtime-store";
import { pinballPageContent } from "@/lib/pinball-content";

const installMatchMediaController = (initialMatches: boolean) => {
  let matches = initialMatches;
  const listeners = new Set<() => void>();

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      get matches() {
        return matches;
      },
      media: query,
      onchange: null,
      addEventListener: vi.fn((event: string, listener: () => void) => {
        if (event === "change") {
          listeners.add(listener);
        }
      }),
      removeEventListener: vi.fn((event: string, listener: () => void) => {
        if (event === "change") {
          listeners.delete(listener);
        }
      }),
      addListener: vi.fn((listener: () => void) => {
        listeners.add(listener);
      }),
      removeListener: vi.fn((listener: () => void) => {
        listeners.delete(listener);
      }),
      dispatchEvent: vi.fn(),
    })),
  });

  return {
    setMatches(nextMatches: boolean) {
      matches = nextMatches;

      for (const listener of listeners) {
        listener();
      }
    },
  };
};

const createRuntimeStoreDouble = () => {
  const snapshot: PinballRenderSnapshot = {
    game: {
      phase: "ready",
      currentBall: 1,
      ballsRemaining: 2,
      score: 0,
    },
    table: {
      id: "test-table",
      width: 1000,
      height: 1400,
    },
    staticBodies: [],
    flippers: [],
    ball: null,
    plunger: {
      laneId: "plunger-lane",
      pullAmount: 0,
      maxPull: 140,
    },
    pathTriggers: [],
    lastPathEvent: null,
    scoreBoard: {
      score: 0,
      balls: 1,
      ballsRemaining: 2,
      combo: 0,
      comboMultiplier: 1.0,
      litTargets: [],
    },
  };

  return {
    engine: {} as never,
    start: vi.fn(),
    dispose: vi.fn(),
    subscribe: vi.fn(() => () => undefined),
    getSnapshot: vi.fn(() => snapshot),
    dispatch: vi.fn(),
  };
};

describe("PinballGameShell", () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requests fullscreen from the desktop shell when the overlay button is pressed", () => {
    const fullscreenTargets: string[] = [];

    installMatchMediaController(true);

    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: vi.fn(function (this: HTMLElement) {
        fullscreenTargets.push(this.dataset.testid ?? "");
        return Promise.resolve();
      }),
    });

    render(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));

    expect(fullscreenTargets).toEqual(["desktop-game-shell"]);
  });

  it("starts one desktop runtime when the desktop breakpoint matches", () => {
    const runtime = createRuntimeStoreDouble();
    const createRuntimeStoreSpy = vi
      .spyOn(gameRuntimeStoreModule, "createGameRuntimeStore")
      .mockReturnValue(runtime);
    installMatchMediaController(true);

    render(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    const desktopShell = screen.getByTestId("desktop-game-shell");
    const mobileShell = screen.queryByTestId("mobile-game-shell");

    expect(
      within(desktopShell).getByTestId("pinball-local-runtime")
    ).toBeDefined();
    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(1);
    expect(runtime.start).toHaveBeenCalledTimes(1);
    expect(runtime.dispose).toHaveBeenCalledTimes(0);
    expect(screen.getAllByTestId("pinball-local-runtime")).toHaveLength(1);
    expect(
      mobileShell
        ? within(mobileShell).queryByTestId("pinball-local-runtime")
        : null
    ).toBeNull();
    expect(screen.queryByTitle("Play 3D Pinball: Space Cadet")).toBeNull();
  });

  it("shows the mobile warning card first and mounts the local runtime after Try Anyway", () => {
    const runtime = createRuntimeStoreDouble();
    const createRuntimeStoreSpy = vi
      .spyOn(gameRuntimeStoreModule, "createGameRuntimeStore")
      .mockReturnValue(runtime);
    installMatchMediaController(false);

    render(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    const mobileShell = screen.getByTestId("mobile-game-shell");
    const desktopShell = screen.queryByTestId("desktop-game-shell");

    expect(within(mobileShell).getByText("Best on Desktop")).toBeDefined();
    expect(
      within(mobileShell).getByText("Requires keyboard (Z, /, Space).")
    ).toBeDefined();
    expect(
      within(mobileShell).queryByTestId("pinball-local-runtime")
    ).toBeNull();
    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(0);
    expect(screen.queryAllByTestId("pinball-local-runtime")).toHaveLength(0);
    expect(screen.queryByTitle("Play 3D Pinball: Space Cadet")).toBeNull();
    expect(desktopShell).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try Anyway" }));

    expect(within(mobileShell).queryByText("Best on Desktop")).toBeNull();
    expect(within(mobileShell).getByTestId("pinball-local-runtime")).toBeDefined();
    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(1);
    expect(runtime.start).toHaveBeenCalledTimes(1);
    expect(runtime.dispose).toHaveBeenCalledTimes(0);
    expect(screen.getAllByTestId("pinball-local-runtime")).toHaveLength(1);
  });

  it("reuses the same runtime when mobile Try Anyway is followed by a resize to desktop", () => {
    const runtime = createRuntimeStoreDouble();
    const createRuntimeStoreSpy = vi
      .spyOn(gameRuntimeStoreModule, "createGameRuntimeStore")
      .mockReturnValue(runtime);
    const viewport = installMatchMediaController(false);

    render(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Try Anyway" }));

    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(1);
    expect(runtime.start).toHaveBeenCalledTimes(1);
    expect(screen.getAllByTestId("pinball-local-runtime")).toHaveLength(1);

    act(() => {
      viewport.setMatches(true);
    });

    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(1);
    expect(runtime.start).toHaveBeenCalledTimes(1);
    expect(runtime.dispose).toHaveBeenCalledTimes(0);
    expect(screen.getAllByTestId("pinball-local-runtime")).toHaveLength(1);
    expect(
      within(screen.getByTestId("desktop-game-shell")).getByTestId(
        "pinball-local-runtime"
      )
    ).toBeDefined();
  });

  it("disposes the current runtime when desktop mode shrinks back to the mobile warning state", () => {
    const desktopRuntime = createRuntimeStoreDouble();
    const mobileRuntime = createRuntimeStoreDouble();
    const createRuntimeStoreSpy = vi
      .spyOn(gameRuntimeStoreModule, "createGameRuntimeStore")
      .mockReturnValueOnce(desktopRuntime)
      .mockReturnValueOnce(mobileRuntime);
    const viewport = installMatchMediaController(true);

    render(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(1);
    expect(desktopRuntime.start).toHaveBeenCalledTimes(1);

    act(() => {
      viewport.setMatches(false);
    });

    expect(desktopRuntime.dispose).toHaveBeenCalledTimes(1);
    expect(screen.queryAllByTestId("pinball-local-runtime")).toHaveLength(0);
    expect(screen.getByText("Best on Desktop")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Try Anyway" }));

    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(2);
    expect(mobileRuntime.start).toHaveBeenCalledTimes(1);
    expect(mobileRuntime.dispose).toHaveBeenCalledTimes(0);
    expect(screen.getAllByTestId("pinball-local-runtime")).toHaveLength(1);
  });

  it("disposes the current runtime when the shell unmounts", () => {
    const runtime = createRuntimeStoreDouble();
    vi.spyOn(gameRuntimeStoreModule, "createGameRuntimeStore").mockReturnValue(
      runtime
    );
    installMatchMediaController(true);

    const { unmount } = render(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    unmount();

    expect(runtime.dispose).toHaveBeenCalledTimes(1);
  });

  it("keeps the runtime surface focusable for keyboard play", () => {
    const runtime = createRuntimeStoreDouble();
    vi.spyOn(gameRuntimeStoreModule, "createGameRuntimeStore").mockReturnValue(
      runtime
    );
    installMatchMediaController(true);

    render(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    expect(screen.getByTestId("pinball-local-runtime").tabIndex).toBe(0);
  });

  it("renders a desktop shell placeholder on the server without mounting any iframe", () => {
    const markup = renderToStaticMarkup(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    expect(markup).toContain('data-testid="desktop-game-shell"');
    expect(markup).toContain('data-testid="desktop-runtime-placeholder"');
    expect(markup).toContain("Loading game...");
    expect(markup).not.toContain("Local Game Core");
    expect(markup).not.toContain("<iframe");
  });
});

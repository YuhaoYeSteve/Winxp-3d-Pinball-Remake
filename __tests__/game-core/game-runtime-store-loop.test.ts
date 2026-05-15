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
    expect(listener).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(48);

    expect(listener).toHaveBeenCalledTimes(4);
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

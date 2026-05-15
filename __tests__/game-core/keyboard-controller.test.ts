import { afterEach, describe, expect, it, vi } from "vitest";

import { attachKeyboardController } from "@/game/input/keyboard-controller";

describe("keyboard controller", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("dispatches semantic actions from keyboard events", () => {
    const dispatch = vi.fn();
    const detach = attachKeyboardController(window, { dispatch });

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F2" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "z" }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "z" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: " " }));
    detach();

    expect(dispatch).toHaveBeenCalledWith("startGame");
    expect(dispatch).toHaveBeenCalledWith("leftFlipperPressed");
    expect(dispatch).toHaveBeenCalledWith("leftFlipperReleased");
    expect(dispatch).toHaveBeenCalledWith("plungerPullStart");
    expect(dispatch).toHaveBeenCalledWith("plungerRelease");
  });

  it("detaches keyboard listeners", () => {
    const dispatch = vi.fn();
    const detach = attachKeyboardController(window, { dispatch });

    detach();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "F2" }));

    expect(dispatch).not.toHaveBeenCalled();
  });

  it("prevents repeated mapped keydown defaults without dispatching again", () => {
    const dispatch = vi.fn();
    const detach = attachKeyboardController(window, { dispatch });
    const event = new KeyboardEvent("keydown", {
      key: " ",
      repeat: true,
      cancelable: true,
    });

    window.dispatchEvent(event);
    detach();

    expect(event.defaultPrevented).toBe(true);
    expect(dispatch).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from "vitest";

import { createFlipperActor } from "@/game/actors/flipper-actor";

describe("flipper actor", () => {
  it("toggles active state", () => {
    const flipper = createFlipperActor("left-flipper", "left");
    flipper.setPressed(true);

    expect(flipper.side).toBe("left");
    expect(flipper.isPressed()).toBe(true);
  });
});

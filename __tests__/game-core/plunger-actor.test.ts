import { describe, expect, it } from "vitest";

import { createPlungerActor } from "@/game/actors/plunger-actor";

describe("plunger actor", () => {
  it("stores pull strength and produces a release force", () => {
    const plunger = createPlungerActor(140, 0.042);
    plunger.pull(80);

    expect(plunger.getPullAmount()).toBe(80);
    expect(plunger.release().y).toBeLessThan(0);
  });
});

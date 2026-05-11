import { describe, expect, it } from "vitest";

import { createPlungerActor } from "@/game/actors/plunger-actor";

describe("plunger actor", () => {
  it("stores pull strength and returns a structured release result", () => {
    const plunger = createPlungerActor(140, 0.042);
    plunger.pull(80);

    expect(plunger.getPullAmount()).toBe(80);
    const release = plunger.release();

    expect(release.pullAmount).toBe(80);
    expect(release.launchForce).toBe(0.042);
    expect(release.impulse.x).toBe(0);
    expect(release.impulse.y).toBeCloseTo(-3.36);
    expect(plunger.getPullAmount()).toBe(0);
  });
});

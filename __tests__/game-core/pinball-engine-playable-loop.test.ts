import { describe, expect, it } from "vitest";

import { engineDefaults } from "@/game/config/engine-defaults";
import { createPinballEngine } from "@/game/engine/pinball-engine";

describe("minimal playable pinball engine", () => {
  it("creates a render snapshot with table geometry and no active ball before start", () => {
    const engine = createPinballEngine();
    const snapshot = engine.getSnapshot();

    expect(snapshot.game.phase).toBe("ready");
    expect(snapshot.table.width).toBeGreaterThan(0);
    expect(snapshot.table.height).toBeGreaterThan(0);
    expect(snapshot.staticBodies.length).toBeGreaterThanOrEqual(4);
    expect(snapshot.flippers).toHaveLength(2);
    expect(snapshot.ball).toBeNull();
    expect(snapshot.plunger.pullAmount).toBe(0);
  });

  it("spawns one ball when the game starts", () => {
    const engine = createPinballEngine();

    engine.dispatch("startGame");

    const snapshot = engine.getSnapshot();
    expect(snapshot.game.phase).toBe("serving");
    expect(snapshot.ball).not.toBeNull();
    expect(snapshot.ball?.radius).toBe(engineDefaults.ballRadius);
    expect(snapshot.ball?.position.x).toBeGreaterThan(0);
    expect(snapshot.ball?.position.y).toBeGreaterThan(0);
  });
});

import { describe, expect, it } from "vitest";

import { engineDefaults } from "@/game/config/engine-defaults";
import { spaceCadetTuning } from "@/game/config/space-cadet-tuning";
import { createPinballEngine } from "@/game/engine/pinball-engine";
import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";

function normalizeVisualAngle(angle: number): number {
  const normalized = ((angle % Math.PI) + Math.PI) % Math.PI;

  return normalized > Math.PI / 2 ? normalized - Math.PI : normalized;
}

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

  it("exposes ballpath triggers in the render snapshot", () => {
    const engine = createPinballEngine();
    const snapshot = engine.getSnapshot();

    expect(snapshot.pathTriggers.map((trigger) => trigger.id)).toEqual(
      expect.arrayContaining([
        "plunger-lane-exit",
        "left-orbit-entry",
        "right-orbit-entry",
        "left-orbit-return",
        "right-orbit-return",
      ])
    );
    expect(snapshot.lastPathEvent).toBeNull();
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

  it("keeps the ball staged above the plunger while serving", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");

    for (let step = 0; step < 180; step += 1) {
      engine.step(engineDefaults.fixedDeltaMs);
    }

    const snapshot = engine.getSnapshot();
    expect(snapshot.game.phase).toBe("serving");
    expect(snapshot.ball?.position).toEqual(table.spawn);
    expect(snapshot.ball?.velocity).toEqual({ x: 0, y: 0 });
  });

  it("charges and releases the plunger to launch the ball into playing", () => {
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");

    expect(engine.getSnapshot().plunger.pullAmount).toBeGreaterThan(0);

    engine.dispatch("plungerRelease");
    engine.step(engineDefaults.fixedDeltaMs);

    const snapshot = engine.getSnapshot();
    expect(snapshot.game.phase).toBe("playing");
    expect(snapshot.ball?.velocity.y).toBeLessThan(0);
    expect(snapshot.plunger.pullAmount).toBe(0);
  });

  it("ignores plunger release until the plunger has been pulled", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");

    engine.dispatch("plungerRelease");
    engine.step(engineDefaults.fixedDeltaMs);

    const snapshot = engine.getSnapshot();
    expect(snapshot.game.phase).toBe("serving");
    expect(snapshot.ball?.position).toEqual(table.spawn);
    expect(snapshot.ball?.velocity).toEqual({ x: 0, y: 0 });
  });

  it("keeps a launched ball in play while it climbs across multiple fixed steps", () => {
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");

    const launchY = engine.getSnapshot().ball?.position.y;
    engine.dispatch("plungerRelease");

    for (let step = 0; step < 36; step += 1) {
      engine.step(engineDefaults.fixedDeltaMs);
      const snapshot = engine.getSnapshot();

      expect(snapshot.game.phase).toBe("playing");
      expect(snapshot.ball).not.toBeNull();
    }

    const snapshot = engine.getSnapshot();
    expect(snapshot.ball?.position.y).toBeLessThan((launchY ?? 0) - 120);
    expect(snapshot.ball?.velocity.y).toBeLessThan(0);
  });

  it("updates flipper snapshots from semantic controls", () => {
    const engine = createPinballEngine();
    engine.dispatch("startGame");

    const idleLeft = engine
      .getSnapshot()
      .flippers.find((flipper) => flipper.side === "left");

    engine.dispatch("leftFlipperPressed");
    engine.step(engineDefaults.fixedDeltaMs);

    const pressedLeft = engine
      .getSnapshot()
      .flippers.find((flipper) => flipper.side === "left");

    expect(pressedLeft?.isPressed).toBe(true);
    expect(pressedLeft?.angle).not.toBe(idleLeft?.angle);
  });

  it("keeps the left and right flippers visually mirrored", () => {
    const engine = createPinballEngine();
    engine.dispatch("startGame");

    const idleSnapshot = engine.getSnapshot();
    const idleLeft = idleSnapshot.flippers.find(
      (flipper) => flipper.side === "left"
    );
    const idleRight = idleSnapshot.flippers.find(
      (flipper) => flipper.side === "right"
    );

    expect(normalizeVisualAngle(idleRight?.angle ?? 0)).toBeCloseTo(
      -normalizeVisualAngle(idleLeft?.angle ?? 0)
    );

    engine.dispatch("leftFlipperPressed");
    engine.dispatch("rightFlipperPressed");

    for (let step = 0; step < 8; step += 1) {
      engine.step(engineDefaults.fixedDeltaMs);
    }

    const activeSnapshot = engine.getSnapshot();
    const activeLeft = activeSnapshot.flippers.find(
      (flipper) => flipper.side === "left"
    );
    const activeRight = activeSnapshot.flippers.find(
      (flipper) => flipper.side === "right"
    );

    expect(normalizeVisualAngle(activeRight?.angle ?? 0)).toBeCloseTo(
      -normalizeVisualAngle(activeLeft?.angle ?? 0)
    );
  });

  it("moves flippers toward their target angle over multiple steps", () => {
    const engine = createPinballEngine();
    engine.dispatch("startGame");

    const idleLeft = engine
      .getSnapshot()
      .flippers.find((flipper) => flipper.side === "left");

    engine.dispatch("leftFlipperPressed");
    engine.step(engineDefaults.fixedDeltaMs);

    const firstStepLeft = engine
      .getSnapshot()
      .flippers.find((flipper) => flipper.side === "left");

    expect(firstStepLeft?.angle).toBeCloseTo(
      (idleLeft?.angle ?? 0) + spaceCadetTuning.flippers.left.angularVelocity
    );
    expect(firstStepLeft?.angle).toBeLessThan(
      spaceCadetTuning.flippers.left.activeAngle
    );
  });

  it("advances the ball position on fixed-step updates", () => {
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");

    const before = engine.getSnapshot().ball?.position.y;
    engine.step(engineDefaults.fixedDeltaMs * 12);
    const after = engine.getSnapshot().ball?.position.y;

    expect(after).not.toBe(before);
  });

  it("routes a launched ball out of the plunger lane into the playfield", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");

    for (let step = 0; step < 120; step += 1) {
      engine.step(engineDefaults.fixedDeltaMs);
    }

    const snapshot = engine.getSnapshot();
    expect(snapshot.game.phase).toBe("playing");
    expect(snapshot.ball).not.toBeNull();
    expect(snapshot.ball?.position.x).toBeLessThan(
      table.plungerLane.x - engineDefaults.ballRadius
    );
  });

  it("records a plunger lane exit event when the launched ball reaches the exit", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");

    engine.forceBallPositionForTest({
      x: table.ballPaths.plungerExit.x + table.ballPaths.plungerExit.width / 2,
      y: table.ballPaths.plungerExit.y + table.ballPaths.plungerExit.height / 2,
    });
    engine.step(engineDefaults.fixedDeltaMs);

    const snapshot = engine.getSnapshot();
    expect(snapshot.lastPathEvent).toEqual(
      expect.objectContaining({
        id: "plunger-lane-exit",
        kind: "plunger-exit",
      })
    );
    expect(
      snapshot.pathTriggers.find((trigger) => trigger.id === "plunger-lane-exit")
        ?.isActive
    ).toBe(true);
  });

  it("records orbit entry and return events from trigger zones", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");

    const leftEntry = table.ballPaths.orbits[0].entry;
    engine.forceBallPositionForTest({
      x: leftEntry.x + leftEntry.width / 2,
      y: leftEntry.y + leftEntry.height / 2,
    });
    engine.step(engineDefaults.fixedDeltaMs);

    expect(engine.getSnapshot().lastPathEvent).toEqual(
      expect.objectContaining({
        id: "left-orbit-entry",
        kind: "orbit-entry",
      })
    );

    const rightReturn = table.ballPaths.orbits[1].return;
    engine.forceBallPositionForTest({
      x: rightReturn.x + rightReturn.width / 2,
      y: rightReturn.y + rightReturn.height / 2,
    });
    engine.step(engineDefaults.fixedDeltaMs);

    expect(engine.getSnapshot().lastPathEvent).toEqual(
      expect.objectContaining({
        id: "right-orbit-return",
        kind: "orbit-return",
      })
    );
  });

  it("records the same path trigger again for a newly served ball", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    const leftEntry = table.ballPaths.orbits[0].entry;
    const leftEntryCenter = {
      x: leftEntry.x + leftEntry.width / 2,
      y: leftEntry.y + leftEntry.height / 2,
    };

    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");
    engine.forceBallPositionForTest(leftEntryCenter);
    engine.step(engineDefaults.fixedDeltaMs);

    const firstEvent = engine.getSnapshot().lastPathEvent;
    expect(firstEvent).toEqual(
      expect.objectContaining({
        id: "left-orbit-entry",
        kind: "orbit-entry",
      })
    );

    engine.forceBallPositionForTest({ x: 500, y: 1420 });
    engine.step(engineDefaults.fixedDeltaMs);
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");
    engine.forceBallPositionForTest(leftEntryCenter);
    engine.step(engineDefaults.fixedDeltaMs);

    const secondEvent = engine.getSnapshot().lastPathEvent;
    expect(secondEvent).toEqual(
      expect.objectContaining({
        id: "left-orbit-entry",
        kind: "orbit-entry",
      })
    );
    expect(secondEvent?.occurredAtMs).toBeGreaterThan(
      firstEvent?.occurredAtMs ?? 0
    );
  });

  it("serves the next ball automatically after a non-final drain", () => {
    const table = createSpaceCadetMainTable();
    const engine = createPinballEngine();
    engine.dispatch("startGame");
    engine.dispatch("plungerPullStart");
    engine.dispatch("plungerRelease");

    engine.forceBallPositionForTest({ x: 500, y: 1420 });
    engine.step(engineDefaults.fixedDeltaMs);

    const snapshot = engine.getSnapshot();
    expect(snapshot.game.phase).toBe("serving");
    expect(snapshot.game.currentBall).toBe(2);
    expect(snapshot.game.ballsRemaining).toBe(2);
    expect(snapshot.ball?.position).toEqual(table.spawn);
    expect(snapshot.ball?.velocity).toEqual({ x: 0, y: 0 });
  });

  it("drains the ball and reaches game over after the final ball", () => {
    const engine = createPinballEngine();
    engine.dispatch("startGame");

    for (let i = 0; i < engineDefaults.maxBallsPerGame; i += 1) {
      engine.dispatch("plungerPullStart");
      engine.dispatch("plungerRelease");
      engine.forceBallPositionForTest({ x: 500, y: 1420 });
      engine.step(engineDefaults.fixedDeltaMs);
    }

    expect(engine.getSnapshot().game.phase).toBe("game-over");
    expect(engine.getSnapshot().game.ballsRemaining).toBe(0);
  });
});

import { describe, expect, it } from "vitest";

import { engineDefaults } from "@/game/config/engine-defaults";
import { createPinballEngine } from "@/game/engine/pinball-engine";
import { createPhysicsWorld } from "@/game/physics/world";
import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";
import { buildTable } from "@/game/table/table-factory";
import type { TableDefinition } from "@/game/types/table";

describe("physics world skeleton", () => {
  it("creates a world with caller-provided gravity and gravityScale", () => {
    const table = createSpaceCadetMainTable();
    const world = createPhysicsWorld({
      gravity: table.gravity,
      gravityScale: engineDefaults.gravityScale,
    });

    expect(world.engine.gravity.x).toBe(table.gravity.x);
    expect(world.engine.gravity.y).toBe(table.gravity.y);
    expect(world.engine.gravity.scale).toBe(engineDefaults.gravityScale);
  });

  it("creates a world and registers the floor body in Matter and the registry", () => {
    const table = createSpaceCadetMainTable();
    const world = createPhysicsWorld({
      gravity: table.gravity,
      gravityScale: engineDefaults.gravityScale,
    });
    const built = buildTable(world, table);
    const floor = built.bodyRegistry.get("floor");

    expect(built.flippers).toHaveLength(2);
    expect(built.bumpers.length).toBeGreaterThanOrEqual(2);
    expect(built.drainZone.id).toBe("drain-zone");
    expect(floor).toBeDefined();
    expect(world.world.bodies).toContain(floor);
  });

  it("fails fast when buildTable receives an invalid table definition", () => {
    const table = createSpaceCadetMainTable();
    const invalidTable: TableDefinition = {
      ...table,
      zones: table.zones.map((zone) =>
        zone.id === table.drainZoneId ? { ...zone, kind: "score" } : zone
      ),
    };
    const world = createPhysicsWorld({
      gravity: invalidTable.gravity,
      gravityScale: engineDefaults.gravityScale,
    });

    expect(() => buildTable(world, invalidTable)).toThrow(
      "drainZoneId must reference a zone with kind='drain'"
    );
  });
});

describe("pinball engine runtime", () => {
  it("starts in ready and enters serving on startGame", () => {
    const engine = createPinballEngine();

    expect(engine.getSnapshot().phase).toBe("ready");
    engine.dispatch("startGame");
    expect(engine.getSnapshot().phase).toBe("serving");
  });

  it("returns a defensive snapshot so external mutation does not leak back in", () => {
    const engine = createPinballEngine();
    const snapshot = engine.getSnapshot();

    snapshot.phase = "game-over";
    snapshot.score = 999_999;

    expect(engine.getSnapshot()).toEqual({
      phase: "ready",
      score: 0,
      ballsRemaining: 3,
      currentBall: 0,
    });
  });
});

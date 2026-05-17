import { describe, expect, it } from "vitest";

import { engineDefaults } from "@/game/config/engine-defaults";
import { createPhysicsWorld } from "@/game/physics/world";
import { spaceCadetTuning } from "@/game/config/space-cadet-tuning";
import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";
import { buildTable } from "@/game/table/table-factory";
import {
  validateTableDefinition,
  type TableDefinition,
} from "@/game/types/table";

function normalizeVisualAngle(angle: number): number {
  const normalized = ((angle % Math.PI) + Math.PI) % Math.PI;

  return normalized > Math.PI / 2 ? normalized - Math.PI : normalized;
}

describe("game core config contracts", () => {
  it("exposes sane engine defaults", () => {
    expect(engineDefaults.fixedDeltaMs).toBe(1000 / 120);
    expect(engineDefaults.ballRadius).toBeGreaterThan(0);
    expect(engineDefaults.maxBallsPerGame).toBe(3);
  });

  it("exposes space cadet tuning values", () => {
    expect(spaceCadetTuning.flippers.left.activeAngle).toBe(0.72);
    expect(spaceCadetTuning.flippers.left.idleAngle).toBe(-0.28);
    expect(
      normalizeVisualAngle(spaceCadetTuning.flippers.right.activeAngle)
    ).toBeCloseTo(-spaceCadetTuning.flippers.left.activeAngle);
    expect(
      normalizeVisualAngle(spaceCadetTuning.flippers.right.idleAngle)
    ).toBeCloseTo(-spaceCadetTuning.flippers.left.idleAngle);
    expect(spaceCadetTuning.plunger.maxPull).toBeGreaterThan(0);
    expect(spaceCadetTuning.plunger.launchForce).toBeGreaterThan(0);
  });

  it("accepts a valid table definition at runtime", () => {
    const table: TableDefinition = {
      id: "main-table",
      width: 1000,
      height: 1400,
      gravity: { x: 0, y: 1 },
      staticBodies: [],
      flippers: [],
      bumpers: [],
      targets: [],
      zones: [
        {
          id: "drain-zone",
          kind: "drain",
          x: 220,
          y: 1290,
          width: 500,
          height: 40,
        },
      ],
      plungerLane: {
        id: "plunger-lane",
        x: 900,
        y: 80,
        width: 64,
        height: 1120,
      },
      spawn: { x: 930, y: 1080 },
      drainZoneId: "drain-zone",
    };

    expect(validateTableDefinition(table)).toBe(table);
  });

  it("rejects a table when drainZoneId does not point to a drain zone", () => {
    const table: TableDefinition = {
      id: "main-table",
      width: 1000,
      height: 1400,
      gravity: { x: 0, y: 1 },
      staticBodies: [],
      flippers: [],
      bumpers: [],
      targets: [],
      zones: [
        {
          id: "score-zone",
          kind: "score",
          x: 220,
          y: 1290,
          width: 500,
          height: 40,
        },
      ],
      plungerLane: {
        id: "plunger-lane",
        x: 900,
        y: 80,
        width: 64,
        height: 1120,
      },
      spawn: { x: 930, y: 1080 },
      drainZoneId: "score-zone",
    };

    expect(() => validateTableDefinition(table)).toThrow(
      "drainZoneId must reference a zone with kind='drain'"
    );
  });

  it("includes flippers, bumpers, a plunger lane, and a drain zone", () => {
    const table = createSpaceCadetMainTable();

    expect(table.flippers).toHaveLength(2);
    expect(table.bumpers.length).toBeGreaterThanOrEqual(2);
    expect(table.plungerLane.id).toBe("plunger-lane");
    expect(table.drainZoneId).toBe("drain-zone");
  });

  it("builds playable wall, lane, drain, and flipper bodies", () => {
    const table = createSpaceCadetMainTable();
    const world = createPhysicsWorld({
      gravity: table.gravity,
      gravityScale: engineDefaults.gravityScale,
    });

    const builtTable = buildTable(world, table);

    expect(builtTable.staticBodies.map((body) => body.kind)).toEqual(
      expect.arrayContaining(["wall", "lane", "floor", "drain"])
    );
    expect(builtTable.flippers).toHaveLength(2);
    expect(builtTable.flippers[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        side: expect.stringMatching(/left|right/),
        length: expect.any(Number),
        width: expect.any(Number),
      })
    );
    expect(builtTable.bodyRegistry.get("floor-left")).toBeDefined();
    expect(builtTable.bodyRegistry.get("floor-right")).toBeDefined();
  });
});

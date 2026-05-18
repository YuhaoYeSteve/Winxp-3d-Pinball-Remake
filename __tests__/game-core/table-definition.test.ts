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
      ballPaths: {
        guides: [],
        plungerExit: {
          id: "plunger-lane-exit",
          kind: "plunger-exit",
          x: 820,
          y: 80,
          width: 80,
          height: 80,
        },
        orbits: [],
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
      ballPaths: {
        guides: [],
        plungerExit: {
          id: "plunger-lane-exit",
          kind: "plunger-exit",
          x: 820,
          y: 80,
          width: 80,
          height: 80,
        },
        orbits: [],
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

  it("defines plunger exit and orbit ballpath geometry", () => {
    const table = createSpaceCadetMainTable();

    expect(table.ballPaths.plungerExit.id).toBe("plunger-lane-exit");
    expect(table.ballPaths.plungerExit.kind).toBe("plunger-exit");
    expect(table.ballPaths.plungerExit.x).toBeLessThan(table.plungerLane.x);
    expect(table.ballPaths.plungerExit.y).toBeLessThan(table.plungerLane.y + 120);

    expect(table.ballPaths.orbits).toHaveLength(2);
    expect(table.ballPaths.orbits.map((orbit) => orbit.side)).toEqual([
      "left",
      "right",
    ]);
    expect(table.ballPaths.orbits.map((orbit) => orbit.entry.id)).toEqual([
      "left-orbit-entry",
      "right-orbit-entry",
    ]);
    expect(table.ballPaths.orbits.map((orbit) => orbit.return.id)).toEqual([
      "left-orbit-return",
      "right-orbit-return",
    ]);
    expect(table.ballPaths.orbits.map((orbit) => orbit.entry.kind)).toEqual([
      "orbit-entry",
      "orbit-entry",
    ]);
    expect(table.ballPaths.orbits.map((orbit) => orbit.return.kind)).toEqual([
      "orbit-return",
      "orbit-return",
    ]);
    const firstOrbit = table.ballPaths.orbits[0];

    if (!firstOrbit) {
      throw new Error("Expected at least one orbit path");
    }

    const plungerExitKind: "plunger-exit" = table.ballPaths.plungerExit.kind;
    const orbitEntryKind: "orbit-entry" = firstOrbit.entry.kind;
    const orbitReturnKind: "orbit-return" = firstOrbit.return.kind;

    expect(plungerExitKind).toBe("plunger-exit");
    expect(orbitEntryKind).toBe("orbit-entry");
    expect(orbitReturnKind).toBe("orbit-return");
  });

  it("keeps orbit entry and return zones inside the table bounds", () => {
    const table = createSpaceCadetMainTable();
    const triggers = [
      table.ballPaths.plungerExit,
      ...table.ballPaths.orbits.flatMap((orbit) => [orbit.entry, orbit.return]),
    ];

    for (const trigger of triggers) {
      expect(trigger.x).toBeGreaterThanOrEqual(0);
      expect(trigger.y).toBeGreaterThanOrEqual(0);
      expect(trigger.x + trigger.width).toBeLessThanOrEqual(table.width);
      expect(trigger.y + trigger.height).toBeLessThanOrEqual(table.height);
    }
  });

  it("defines renderable ballpath guide walls", () => {
    const table = createSpaceCadetMainTable();

    expect(table.ballPaths.guides.map((guide) => guide.id)).toEqual(
      expect.arrayContaining([
        "plunger-exit-guide",
        "left-orbit-outer-guide",
        "right-orbit-outer-guide",
      ])
    );
    expect(table.ballPaths.guides.every((guide) => guide.width > 0)).toBe(true);
    expect(table.ballPaths.guides.every((guide) => guide.height > 0)).toBe(true);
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

  it("builds ballpath guide bodies and trigger sensors", () => {
    const table = createSpaceCadetMainTable();
    const world = createPhysicsWorld({
      gravity: table.gravity,
      gravityScale: engineDefaults.gravityScale,
    });

    const builtTable = buildTable(world, table);

    expect(builtTable.staticBodies.map((body) => body.id)).toEqual(
      expect.arrayContaining([
        "plunger-exit-guide",
        "left-orbit-outer-guide",
        "right-orbit-outer-guide",
      ])
    );
    expect(builtTable.staticBodies.map((body) => body.kind)).toContain(
      "ballpath"
    );
    expect(builtTable.pathTriggers.map((trigger) => trigger.id)).toEqual(
      expect.arrayContaining([
        "plunger-lane-exit",
        "left-orbit-entry",
        "right-orbit-entry",
        "left-orbit-return",
        "right-orbit-return",
      ])
    );
    expect(builtTable.bodyRegistry.get("plunger-lane-exit")?.isSensor).toBe(
      true
    );

    const plungerExitGuide = table.ballPaths.guides.find(
      (guide) => guide.id === "plunger-exit-guide"
    );
    const plungerExitGuideSnapshot = builtTable.staticBodies.find(
      (body) => body.id === "plunger-exit-guide"
    );
    const plungerExitGuideBody = builtTable.bodyRegistry.get(
      "plunger-exit-guide"
    );

    expect(plungerExitGuide).toBeDefined();
    expect(plungerExitGuideSnapshot?.x).toBe(
      plungerExitGuide!.x + plungerExitGuide!.width / 2
    );
    expect(plungerExitGuideSnapshot?.y).toBe(
      plungerExitGuide!.y + plungerExitGuide!.height / 2
    );
    expect(plungerExitGuideSnapshot?.angle).toBe(plungerExitGuide!.angle);
    expect(plungerExitGuideBody?.position.x).toBe(
      plungerExitGuide!.x + plungerExitGuide!.width / 2
    );
    expect(plungerExitGuideBody?.position.y).toBe(
      plungerExitGuide!.y + plungerExitGuide!.height / 2
    );
    expect(plungerExitGuideBody?.angle).toBe(plungerExitGuide!.angle);
  });
});

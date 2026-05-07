import { describe, expect, it } from "vitest";

import { engineDefaults } from "@/game/config/engine-defaults";
import { spaceCadetTuning } from "@/game/config/space-cadet-tuning";
import type { TableDefinition } from "@/game/types/table";

describe("game core config contracts", () => {
  it("exposes sane engine defaults", () => {
    expect(engineDefaults.fixedDeltaMs).toBe(1000 / 120);
    expect(engineDefaults.ballRadius).toBeGreaterThan(0);
    expect(engineDefaults.maxBallsPerGame).toBe(3);
  });

  it("exposes space cadet tuning values", () => {
    expect(spaceCadetTuning.flippers.left.maxAngle).toBeGreaterThan(0);
    expect(spaceCadetTuning.plunger.maxPull).toBeGreaterThan(0);
  });

  it("accepts a table definition shape", () => {
    const table: TableDefinition = {
      id: "main-table",
      width: 1000,
      height: 1400,
      gravity: { x: 0, y: 1 },
      staticBodies: [],
      flippers: [],
      bumpers: [],
      targets: [],
      zones: [],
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

    expect(table.drainZoneId).toBe("drain-zone");
  });
});

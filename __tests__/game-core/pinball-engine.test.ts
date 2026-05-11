import { describe, expect, it } from "vitest";

import { createPhysicsWorld } from "@/game/physics/world";
import { createSpaceCadetMainTable } from "@/game/table/space-cadet-main-table";
import { buildTable } from "@/game/table/table-factory";

describe("physics world skeleton", () => {
  it("creates a world and registers core table entities", () => {
    const world = createPhysicsWorld();
    const table = createSpaceCadetMainTable();
    const built = buildTable(world, table);

    expect(built.flippers).toHaveLength(2);
    expect(built.bumpers.length).toBeGreaterThanOrEqual(2);
    expect(built.drainZone.id).toBe("drain-zone");
  });
});

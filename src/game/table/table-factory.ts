import Matter from "matter-js";

import { BodyRegistry } from "@/game/physics/body-registry";
import type { PhysicsWorld } from "@/game/physics/world";
import {
  validateTableDefinition,
  type TableDefinition,
} from "@/game/types/table";

export interface BuiltTable {
  flippers: { id: string }[];
  bumpers: { id: string }[];
  drainZone: { id: string };
  bodyRegistry: BodyRegistry;
}

export function buildTable(world: PhysicsWorld, table: TableDefinition): BuiltTable {
  const validatedTable = validateTableDefinition(table);
  const bodyRegistry = new BodyRegistry();
  const floor = Matter.Bodies.rectangle(
    validatedTable.width / 2,
    validatedTable.height + 20,
    validatedTable.width,
    40,
    { isStatic: true }
  );

  Matter.World.add(world.world, floor);
  bodyRegistry.register("floor", floor);

  return {
    flippers: validatedTable.flippers.map((flipper) => ({ id: flipper.id })),
    bumpers: validatedTable.bumpers.map((bumper) => ({ id: bumper.id })),
    drainZone: { id: validatedTable.drainZoneId },
    bodyRegistry,
  };
}

import Matter from "matter-js";

import { BodyRegistry } from "@/game/physics/body-registry";
import type { PhysicsWorld } from "@/game/physics/world";
import type { TableDefinition } from "@/game/types/table";

export interface BuiltTable {
  flippers: { id: string }[];
  bumpers: { id: string }[];
  drainZone: { id: string };
  bodyRegistry: BodyRegistry;
}

export function buildTable(world: PhysicsWorld, table: TableDefinition): BuiltTable {
  const bodyRegistry = new BodyRegistry();
  const floor = Matter.Bodies.rectangle(
    table.width / 2,
    table.height + 20,
    table.width,
    40,
    { isStatic: true }
  );

  Matter.World.add(world.world, floor);
  bodyRegistry.register("floor", floor);

  return {
    flippers: table.flippers.map((flipper) => ({ id: flipper.id })),
    bumpers: table.bumpers.map((bumper) => ({ id: bumper.id })),
    drainZone: { id: table.drainZoneId },
    bodyRegistry,
  };
}

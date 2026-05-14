import Matter from "matter-js";

import { BodyRegistry } from "@/game/physics/body-registry";
import type { PhysicsWorld } from "@/game/physics/world";
import {
  validateTableDefinition,
  type TableDefinition,
} from "@/game/types/table";

export interface BuiltStaticBody {
  id: string;
  kind: "wall" | "lane" | "floor" | "drain";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BuiltFlipper {
  id: string;
  side: "left" | "right";
  body: Matter.Body;
  length: number;
  width: number;
}

export interface BuiltTable {
  staticBodies: BuiltStaticBody[];
  flippers: BuiltFlipper[];
  bumpers: { id: string }[];
  drainZone: { id: string; x: number; y: number; width: number; height: number };
  bodyRegistry: BodyRegistry;
}

export function buildTable(world: PhysicsWorld, table: TableDefinition): BuiltTable {
  const validatedTable = validateTableDefinition(table);
  const bodyRegistry = new BodyRegistry();
  const wallThickness = 32;
  const drainZone = validatedTable.zones.find(
    (zone) => zone.id === validatedTable.drainZoneId
  );

  if (!drainZone) {
    throw new Error("validated table must include a drain zone");
  }

  const staticBodies: BuiltStaticBody[] = [
    {
      id: "left-wall",
      kind: "wall",
      x: -wallThickness / 2,
      y: validatedTable.height / 2,
      width: wallThickness,
      height: validatedTable.height,
    },
    {
      id: "right-wall",
      kind: "wall",
      x: validatedTable.width + wallThickness / 2,
      y: validatedTable.height / 2,
      width: wallThickness,
      height: validatedTable.height,
    },
    {
      id: "top-wall",
      kind: "wall",
      x: validatedTable.width / 2,
      y: -wallThickness / 2,
      width: validatedTable.width,
      height: wallThickness,
    },
    {
      id: "floor-left",
      kind: "floor",
      x: validatedTable.width * 0.22,
      y: validatedTable.height + wallThickness / 2,
      width: validatedTable.width * 0.44,
      height: wallThickness,
    },
    {
      id: "floor-right",
      kind: "floor",
      x: validatedTable.width * 0.78,
      y: validatedTable.height + wallThickness / 2,
      width: validatedTable.width * 0.44,
      height: wallThickness,
    },
    {
      id: `${validatedTable.plungerLane.id}-wall-left`,
      kind: "lane",
      x: validatedTable.plungerLane.x - wallThickness / 2,
      y: validatedTable.plungerLane.y + validatedTable.plungerLane.height / 2,
      width: wallThickness,
      height: validatedTable.plungerLane.height,
    },
    {
      id: `${validatedTable.plungerLane.id}-wall-right`,
      kind: "lane",
      x:
        validatedTable.plungerLane.x +
        validatedTable.plungerLane.width +
        wallThickness / 2,
      y: validatedTable.plungerLane.y + validatedTable.plungerLane.height / 2,
      width: wallThickness,
      height: validatedTable.plungerLane.height,
    },
    {
      id: drainZone.id,
      kind: "drain",
      x: drainZone.x + drainZone.width / 2,
      y: drainZone.y + drainZone.height / 2,
      width: drainZone.width,
      height: drainZone.height,
    },
  ];

  for (const body of staticBodies) {
    if (body.kind === "drain") {
      continue;
    }

    const matterBody = Matter.Bodies.rectangle(
      body.x,
      body.y,
      body.width,
      body.height,
      { isStatic: true, label: body.id }
    );
    Matter.World.add(world.world, matterBody);
    bodyRegistry.register(body.id, matterBody);
  }

  const flippers = validatedTable.flippers.map((flipper) => {
    const matterBody = Matter.Bodies.rectangle(
      flipper.pivot.x,
      flipper.pivot.y,
      flipper.length,
      flipper.width,
      {
        isStatic: true,
        label: flipper.id,
      }
    );
    Matter.World.add(world.world, matterBody);
    bodyRegistry.register(flipper.id, matterBody);

    return {
      id: flipper.id,
      side: flipper.side,
      body: matterBody,
      length: flipper.length,
      width: flipper.width,
    };
  });

  return {
    staticBodies,
    flippers,
    bumpers: validatedTable.bumpers.map((bumper) => ({ id: bumper.id })),
    drainZone: {
      id: drainZone.id,
      x: drainZone.x,
      y: drainZone.y,
      width: drainZone.width,
      height: drainZone.height,
    },
    bodyRegistry,
  };
}

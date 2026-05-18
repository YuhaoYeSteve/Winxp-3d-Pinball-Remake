import Matter from "matter-js";

import { BodyRegistry } from "@/game/physics/body-registry";
import type { PhysicsWorld } from "@/game/physics/world";
import {
  validateTableDefinition,
  type TableDefinition,
} from "@/game/types/table";

export interface BuiltStaticBody {
  id: string;
  kind: "wall" | "lane" | "floor" | "drain" | "ballpath";
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
}

export interface BuiltFlipper {
  id: string;
  side: "left" | "right";
  body: Matter.Body;
  length: number;
  width: number;
}

export interface BuiltPathTrigger {
  id: string;
  kind: "plunger-exit" | "orbit-entry" | "orbit-return";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BuiltTable {
  staticBodies: BuiltStaticBody[];
  flippers: BuiltFlipper[];
  bumpers: { id: string }[];
  drainZone: { id: string; x: number; y: number; width: number; height: number };
  pathTriggers: BuiltPathTrigger[];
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

  staticBodies.push(
    ...validatedTable.ballPaths.guides.map((guide) => ({
      id: guide.id,
      kind: "ballpath" as const,
      x: guide.x,
      y: guide.y,
      width: guide.width,
      height: guide.height,
      angle: guide.angle,
    }))
  );

  for (const body of staticBodies) {
    if (body.kind === "drain") {
      continue;
    }

    const matterX = body.kind === "ballpath" ? body.x + body.width / 2 : body.x;
    const matterY =
      body.kind === "ballpath" ? body.y + body.height / 2 : body.y;
    const matterBody = Matter.Bodies.rectangle(
      matterX,
      matterY,
      body.width,
      body.height,
      {
        angle: body.angle ?? 0,
        isStatic: true,
        label: body.id,
      }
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

  const pathTriggers: BuiltPathTrigger[] = [
    validatedTable.ballPaths.plungerExit,
    ...validatedTable.ballPaths.orbits.flatMap((orbit) => [
      orbit.entry,
      orbit.return,
    ]),
  ].map((trigger) => ({ ...trigger }));

  for (const trigger of pathTriggers) {
    const sensorBody = Matter.Bodies.rectangle(
      trigger.x + trigger.width / 2,
      trigger.y + trigger.height / 2,
      trigger.width,
      trigger.height,
      {
        isSensor: true,
        isStatic: true,
        label: trigger.id,
      }
    );
    Matter.World.add(world.world, sensorBody);
    bodyRegistry.register(trigger.id, sensorBody);
  }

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
    pathTriggers,
    bodyRegistry,
  };
}

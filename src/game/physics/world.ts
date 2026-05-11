import Matter from "matter-js";

import type { Vector2 } from "@/game/types/core";

export interface PhysicsWorld {
  engine: Matter.Engine;
  world: Matter.World;
}

export interface PhysicsWorldOptions {
  gravity: Vector2;
  gravityScale: number;
}

export function createPhysicsWorld({
  gravity,
  gravityScale,
}: PhysicsWorldOptions): PhysicsWorld {
  const engine = Matter.Engine.create({
    gravity: { x: gravity.x, y: gravity.y, scale: gravityScale },
  });

  return {
    engine,
    world: engine.world,
  };
}

import type { Vector2 } from "@/game/types/core";

export interface StaticBodyDefinition {
  id: string;
  points: Vector2[];
}

export interface FlipperDefinition {
  id: string;
  side: "left" | "right";
  pivot: Vector2;
  length: number;
  width: number;
}

export interface BumperDefinition {
  id: string;
  center: Vector2;
  radius: number;
  scoreValue: number;
}

export interface TargetDefinition {
  id: string;
  center: Vector2;
  width: number;
  height: number;
  scoreValue: number;
}

export interface ZoneDefinition {
  id: string;
  kind: "drain" | "trigger" | "score";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlungerLaneDefinition {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BallPathGuideDefinition {
  id: string;
  kind: "guide" | "orbit";
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
}

export interface BallPathTriggerDefinition {
  id: string;
  kind: "plunger-exit" | "orbit-entry" | "orbit-return";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OrbitPathDefinition {
  id: string;
  side: "left" | "right";
  entry: BallPathTriggerDefinition;
  return: BallPathTriggerDefinition;
}

export interface BallPathDefinition {
  guides: BallPathGuideDefinition[];
  plungerExit: BallPathTriggerDefinition;
  orbits: OrbitPathDefinition[];
}

export interface TableDefinition {
  id: string;
  width: number;
  height: number;
  gravity: Vector2;
  staticBodies: StaticBodyDefinition[];
  flippers: FlipperDefinition[];
  bumpers: BumperDefinition[];
  targets: TargetDefinition[];
  zones: ZoneDefinition[];
  plungerLane: PlungerLaneDefinition;
  ballPaths: BallPathDefinition;
  spawn: Vector2;
  drainZoneId: string;
}

export function validateTableDefinition(table: TableDefinition): TableDefinition {
  const drainZone = table.zones.find((zone) => zone.id === table.drainZoneId);

  if (!drainZone || drainZone.kind !== "drain") {
    throw new Error("drainZoneId must reference a zone with kind='drain'");
  }

  return table;
}

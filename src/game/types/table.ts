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
  /** Top-left x coordinate in table-space pixels. */
  x: number;
  /** Top-left y coordinate in table-space pixels. */
  y: number;
  /** Axis-aligned guide bounding-box width before optional angle rotation. */
  width: number;
  /** Axis-aligned guide bounding-box height before optional angle rotation. */
  height: number;
  angle?: number;
}

type BallPathTriggerKind = "plunger-exit" | "orbit-entry" | "orbit-return";

export interface BallPathTriggerDefinition<
  Kind extends BallPathTriggerKind = BallPathTriggerKind,
> {
  id: string;
  kind: Kind;
  /** Top-left x coordinate in table-space pixels. */
  x: number;
  /** Top-left y coordinate in table-space pixels. */
  y: number;
  /** Axis-aligned trigger sensor width. */
  width: number;
  /** Axis-aligned trigger sensor height. */
  height: number;
}

export interface OrbitPathDefinition {
  id: string;
  side: "left" | "right";
  entry: BallPathTriggerDefinition<"orbit-entry">;
  return: BallPathTriggerDefinition<"orbit-return">;
}

export interface BallPathDefinition {
  guides: BallPathGuideDefinition[];
  plungerExit: BallPathTriggerDefinition<"plunger-exit">;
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

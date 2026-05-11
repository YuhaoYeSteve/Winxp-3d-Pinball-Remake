import type { TableDefinition } from "@/game/types/table";

export function createSpaceCadetMainTable(): TableDefinition {
  return {
    id: "space-cadet-main",
    width: 1000,
    height: 1400,
    gravity: { x: 0, y: 1 },
    staticBodies: [
      {
        id: "outer-wall",
        points: [
          { x: 60, y: 60 },
          { x: 60, y: 1240 },
          { x: 860, y: 1240 },
          { x: 860, y: 60 },
        ],
      },
    ],
    flippers: [
      {
        id: "left-flipper",
        side: "left",
        pivot: { x: 360, y: 1180 },
        length: 120,
        width: 24,
      },
      {
        id: "right-flipper",
        side: "right",
        pivot: { x: 560, y: 1180 },
        length: 120,
        width: 24,
      },
    ],
    bumpers: [
      { id: "bumper-a", center: { x: 360, y: 360 }, radius: 32, scoreValue: 150 },
      { id: "bumper-b", center: { x: 540, y: 300 }, radius: 32, scoreValue: 150 },
    ],
    targets: [
      { id: "target-a", center: { x: 280, y: 520 }, width: 18, height: 48, scoreValue: 75 },
    ],
    zones: [
      { id: "drain-zone", kind: "drain", x: 220, y: 1290, width: 500, height: 40 },
    ],
    plungerLane: {
      id: "plunger-lane",
      x: 890,
      y: 70,
      width: 56,
      height: 1180,
    },
    spawn: { x: 918, y: 1120 },
    drainZoneId: "drain-zone",
  };
}

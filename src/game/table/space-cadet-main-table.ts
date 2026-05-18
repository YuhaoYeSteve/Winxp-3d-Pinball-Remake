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
    ballPaths: {
      guides: [
        {
          id: "plunger-exit-guide",
          kind: "guide",
          x: 816,
          y: 132,
          width: 138,
          height: 22,
          angle: -0.35,
        },
        {
          id: "left-orbit-outer-guide",
          kind: "orbit",
          x: 104,
          y: 430,
          width: 28,
          height: 760,
        },
        {
          id: "right-orbit-outer-guide",
          kind: "orbit",
          x: 800,
          y: 430,
          width: 28,
          height: 760,
        },
        {
          id: "left-orbit-return-guide",
          kind: "guide",
          x: 210,
          y: 1000,
          width: 190,
          height: 22,
          angle: 0.36,
        },
        {
          id: "right-orbit-return-guide",
          kind: "guide",
          x: 700,
          y: 1000,
          width: 190,
          height: 22,
          angle: -0.36,
        },
      ],
      plungerExit: {
        id: "plunger-lane-exit",
        kind: "plunger-exit",
        x: 806,
        y: 78,
        width: 86,
        height: 86,
      },
      orbits: [
        {
          id: "left-orbit",
          side: "left",
          entry: {
            id: "left-orbit-entry",
            kind: "orbit-entry",
            x: 128,
            y: 880,
            width: 92,
            height: 120,
          },
          return: {
            id: "left-orbit-return",
            kind: "orbit-return",
            x: 164,
            y: 1010,
            width: 120,
            height: 100,
          },
        },
        {
          id: "right-orbit",
          side: "right",
          entry: {
            id: "right-orbit-entry",
            kind: "orbit-entry",
            x: 688,
            y: 880,
            width: 92,
            height: 120,
          },
          return: {
            id: "right-orbit-return",
            kind: "orbit-return",
            x: 626,
            y: 1010,
            width: 120,
            height: 100,
          },
        },
      ],
    },
    spawn: { x: 918, y: 1120 },
    drainZoneId: "drain-zone",
  };
}

export const spaceCadetTuning = {
  flippers: {
    left: {
      activeAngle: 0.72,
      idleAngle: -0.28,
      angularVelocity: 0.22,
    },
    right: {
      activeAngle: Math.PI - 0.72,
      idleAngle: Math.PI + 0.28,
      angularVelocity: 0.22,
    },
  },
  plunger: {
    maxPull: 140,
    launchForce: 0.2,
    laneExitVelocity: { x: -8, y: 3 },
  },
  bumper: {
    restitution: 1.2,
  },
} as const;

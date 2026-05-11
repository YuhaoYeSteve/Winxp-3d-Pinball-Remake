export const spaceCadetTuning = {
  flippers: {
    left: {
      activeAngle: 0.72,
      idleAngle: -0.28,
      angularVelocity: 0.22,
    },
    right: {
      activeAngle: 3.42,
      idleAngle: 4.38,
      angularVelocity: 0.22,
    },
  },
  plunger: {
    maxPull: 140,
    launchForce: 0.042,
  },
  bumper: {
    restitution: 1.2,
  },
} as const;

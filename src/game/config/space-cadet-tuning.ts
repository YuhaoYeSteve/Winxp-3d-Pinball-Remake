export const spaceCadetTuning = {
  flippers: {
    left: {
      maxAngle: 0.72,
      restAngle: -0.28,
      angularVelocity: 0.22,
    },
    right: {
      maxAngle: 3.42,
      restAngle: 4.38,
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

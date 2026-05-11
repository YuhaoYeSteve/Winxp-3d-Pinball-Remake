export interface BallActorSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function createBallSnapshot(): BallActorSnapshot {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
  };
}

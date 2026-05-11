import type { Vector2 } from "@/game/types/core";

export interface PlungerActor {
  pull(amount: number): void;
  release(): Vector2;
  getPullAmount(): number;
}

export function createPlungerActor(
  maxPull: number,
  launchForce: number
): PlungerActor {
  let pullAmount = 0;

  return {
    pull(amount) {
      pullAmount = Math.max(0, Math.min(maxPull, amount));
    },
    release() {
      const output = { x: 0, y: -pullAmount * launchForce };
      pullAmount = 0;
      return output;
    },
    getPullAmount() {
      return pullAmount;
    },
  };
}

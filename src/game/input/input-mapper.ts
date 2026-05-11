import type { GameAction } from "@/game/types/core";

const keyDownMap: Record<string, GameAction> = {
  z: "leftFlipperPressed",
  "/": "rightFlipperPressed",
  " ": "plungerPullStart",
  F2: "startGame",
  F3: "pauseGame",
};

const keyUpMap: Record<string, GameAction> = {
  z: "leftFlipperReleased",
  "/": "rightFlipperReleased",
  " ": "plungerRelease",
};

export function mapKeyDownToAction(key: string): GameAction | null {
  return keyDownMap[key] ?? null;
}

export function mapKeyUpToAction(key: string): GameAction | null {
  return keyUpMap[key] ?? null;
}

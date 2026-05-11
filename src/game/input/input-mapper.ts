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

function normalizeKey(key: string): string {
  if (key === " " || key === "Space" || key === "Spacebar") {
    return " ";
  }

  if (key === "/" || key === "Slash") {
    return "/";
  }

  return key.length === 1 ? key.toLowerCase() : key.toUpperCase();
}

export function mapKeyDownToAction(key: string): GameAction | null {
  return keyDownMap[normalizeKey(key)] ?? null;
}

export function mapKeyUpToAction(key: string): GameAction | null {
  return keyUpMap[normalizeKey(key)] ?? null;
}

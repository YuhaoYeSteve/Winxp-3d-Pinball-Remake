export type GamePhase =
  | "booting"
  | "ready"
  | "serving"
  | "playing"
  | "ball-drained"
  | "paused"
  | "game-over";

export type GameAction =
  | "leftFlipperPressed"
  | "leftFlipperReleased"
  | "rightFlipperPressed"
  | "rightFlipperReleased"
  | "plungerPullStart"
  | "plungerPullUpdate"
  | "plungerRelease"
  | "startGame"
  | "pauseGame";

export interface Vector2 {
  x: number;
  y: number;
}

export type GameEventType =
  | "ball-spawned"
  | "ball-drained"
  | "flipper-fired"
  | "plunger-released"
  | "bumper-hit"
  | "target-hit"
  | "zone-entered"
  | "score-awarded";

export interface GameEvent {
  type: GameEventType;
  entityId?: string;
  payload?: Record<string, number | string | boolean>;
}

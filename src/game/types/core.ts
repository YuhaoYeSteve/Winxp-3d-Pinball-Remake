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

export type GameZoneKind = "drain" | "trigger" | "score";

export type GameEvent =
  | {
      type: "ball-spawned";
      entityId: string;
      position: Vector2;
    }
  | {
      type: "ball-drained";
      entityId: string;
      drainZoneId: string;
    }
  | {
      type: "flipper-fired";
      entityId: string;
      flipperId: string;
      side: "left" | "right";
    }
  | {
      type: "plunger-released";
      entityId: string;
      pullAmount: number;
      launchForce: number;
    }
  | {
      type: "bumper-hit";
      entityId: string;
      bumperId: string;
      scoreValue: number;
    }
  | {
      type: "target-hit";
      entityId: string;
      targetId: string;
      scoreValue: number;
    }
  | {
      type: "zone-entered";
      entityId: string;
      zoneId: string;
      zoneKind: GameZoneKind;
    }
  | {
      type: "score-awarded";
      amount: number;
      reason: string;
      entityId?: string;
    };

export type GameEventType = GameEvent["type"];

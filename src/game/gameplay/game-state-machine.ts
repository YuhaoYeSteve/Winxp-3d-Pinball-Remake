import { engineDefaults } from "@/game/config/engine-defaults";
import type { GamePhase } from "@/game/types/core";

export interface GameStateSnapshot {
  phase: GamePhase;
  score: number;
  ballsRemaining: number;
  currentBall: number;
}

export type GameStateAction =
  | "leftFlipperPressed"
  | "leftFlipperReleased"
  | "rightFlipperPressed"
  | "rightFlipperReleased"
  | "plungerPullStart"
  | "plungerPullUpdate"
  | "plungerRelease"
  | "startGame"
  | "ball-drained"
  | "pauseGame"
  | "resumeGame";

export function createInitialGameState(): GameStateSnapshot {
  return {
    phase: "ready",
    score: 0,
    ballsRemaining: engineDefaults.maxBallsPerGame,
    currentBall: 0,
  };
}

export function reduceGameAction(
  state: GameStateSnapshot,
  action: GameStateAction
): GameStateSnapshot {
  if (action === "startGame" && state.phase === "ready") {
    return {
      ...state,
      phase: "serving",
      currentBall: 1,
      ballsRemaining: engineDefaults.maxBallsPerGame,
    };
  }

  if (action === "startGame" && state.phase === "ball-drained") {
    return {
      ...state,
      phase: "serving",
    };
  }

  if (action === "startGame" && state.phase === "game-over") {
    return {
      ...createInitialGameState(),
      phase: "serving",
      currentBall: 1,
    };
  }

  if (action === "ball-drained") {
    if (state.phase !== "playing") {
      return state;
    }

    if (state.ballsRemaining <= 1) {
      return {
        ...state,
        phase: "game-over",
        ballsRemaining: 0,
      };
    }

    return {
      ...state,
      phase: "ball-drained",
      ballsRemaining: state.ballsRemaining - 1,
      currentBall: state.currentBall + 1,
    };
  }

  if (action === "pauseGame" && state.phase === "playing") {
    return { ...state, phase: "paused" };
  }

  if (action === "resumeGame" && state.phase === "paused") {
    return { ...state, phase: "playing" };
  }

  return state;
}

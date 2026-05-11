import type { GameStateSnapshot } from "@/game/gameplay/game-state-machine";

export interface ScoreBoard {
  read(snapshot: GameStateSnapshot): number;
}

export function createScoreBoard(): ScoreBoard {
  return {
    read(snapshot) {
      return snapshot.score;
    },
  };
}

export function awardScore(
  snapshot: GameStateSnapshot,
  value: number
): GameStateSnapshot {
  return {
    ...snapshot,
    score: snapshot.score + value,
  };
}

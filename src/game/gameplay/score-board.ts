import { spaceCadetTuning } from "@/game/config/space-cadet-tuning";
import type { GameStateSnapshot } from "@/game/gameplay/game-state-machine";

export interface ScoreBoardRenderSnapshot {
  score: number;
  balls: number;
  ballsRemaining: number;
  combo: number;
  comboMultiplier: number;
  litTargets: string[];
}

export interface ScoreBoard {
  getSnapshot(): ScoreBoardRenderSnapshot;
  addScore(points: number): void;
  bumpCombo(): void;
  resetCombo(): void;
  lightTarget(targetId: string): void;
  resetTargets(): void;
  update(state: GameStateSnapshot): void;
}

export function createScoreBoard(): ScoreBoard {
  let score = 0;
  let balls = 0;
  let ballsRemaining = 0;
  let combo = 0;
  let comboMultiplier = 1.0;
  const litTargets = new Set<string>();

  return {
    getSnapshot() {
      return {
        score,
        balls,
        ballsRemaining,
        combo,
        comboMultiplier,
        litTargets: Array.from(litTargets),
      };
    },

    addScore(points: number) {
      score += points;
    },

    bumpCombo() {
      combo += 1;
      comboMultiplier = Math.min(
        1.0 + combo * 0.5,
        spaceCadetTuning.combo.maxMultiplier
      );
    },

    resetCombo() {
      combo = 0;
      comboMultiplier = 1.0;
    },

    lightTarget(targetId: string) {
      litTargets.add(targetId);
    },

    resetTargets() {
      litTargets.clear();
    },

    update(state: GameStateSnapshot) {
      score = state.score;
      balls = state.currentBall;
      ballsRemaining = state.ballsRemaining;
    },
  };
}

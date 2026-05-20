import { describe, expect, it } from "vitest";

import { createInitialGameState } from "@/game/gameplay/game-state-machine";
import { createScoreBoard } from "@/game/gameplay/score-board";

describe("score board", () => {
  it("starts with zero combo and no lit targets", () => {
    const scoreBoard = createScoreBoard();
    const snapshot = scoreBoard.getSnapshot();

    expect(snapshot.score).toBe(0);
    expect(snapshot.combo).toBe(0);
    expect(snapshot.comboMultiplier).toBe(1.0);
    expect(snapshot.litTargets).toEqual([]);
  });

  it("adds score without changing combo", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.addScore(1000);
    const snapshot = scoreBoard.getSnapshot();

    expect(snapshot.score).toBe(1000);
    expect(snapshot.combo).toBe(0);
  });

  it("bumps combo and applies multiplier", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.bumpCombo();
    expect(scoreBoard.getSnapshot().combo).toBe(1);
    expect(scoreBoard.getSnapshot().comboMultiplier).toBe(1.5);

    scoreBoard.bumpCombo();
    scoreBoard.bumpCombo();
    expect(scoreBoard.getSnapshot().combo).toBe(3);
    expect(scoreBoard.getSnapshot().comboMultiplier).toBe(2.0);
  });

  it("resets combo to zero and multiplier to one", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.bumpCombo();
    scoreBoard.resetCombo();

    const snapshot = scoreBoard.getSnapshot();
    expect(snapshot.combo).toBe(0);
    expect(snapshot.comboMultiplier).toBe(1.0);
  });

  it("lights targets and keeps them in a set", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.lightTarget("plunger-lane-exit");
    scoreBoard.lightTarget("left-orbit-entry");
    scoreBoard.lightTarget("plunger-lane-exit");

    const snapshot = scoreBoard.getSnapshot();
    expect(snapshot.litTargets).toEqual(
      expect.arrayContaining(["plunger-lane-exit", "left-orbit-entry"])
    );
    expect(snapshot.litTargets).toHaveLength(2);
  });

  it("resets targets without changing score", () => {
    const scoreBoard = createScoreBoard();
    scoreBoard.addScore(1000);
    scoreBoard.lightTarget("plunger-lane-exit");
    scoreBoard.resetTargets();

    const snapshot = scoreBoard.getSnapshot();
    expect(snapshot.score).toBe(1000);
    expect(snapshot.litTargets).toEqual([]);
  });

  it("updates from GameStateSnapshot", () => {
    const scoreBoard = createScoreBoard();
    const state = createInitialGameState();
    scoreBoard.update(state);

    const snapshot = scoreBoard.getSnapshot();
    expect(snapshot.score).toBe(state.score);
    expect(snapshot.ballsRemaining).toBe(state.ballsRemaining);
  });
});

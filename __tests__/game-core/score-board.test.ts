import { describe, expect, it } from "vitest";

import { createInitialGameState } from "@/game/gameplay/game-state-machine";
import { awardScore, createScoreBoard } from "@/game/gameplay/score-board";

describe("score board", () => {
  it("uses GameStateSnapshot.score as the only score source", () => {
    const board = createScoreBoard();
    const initial = createInitialGameState();
    const next = awardScore(initial, 250);

    expect(board.read(initial)).toBe(0);
    expect(board.read(next)).toBe(250);
    expect(next.score).toBe(250);
    expect("total" in board).toBe(false);
  });
});

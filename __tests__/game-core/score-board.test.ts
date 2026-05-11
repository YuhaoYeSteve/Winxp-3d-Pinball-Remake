import { describe, expect, it } from "vitest";

import { awardScore, createScoreBoard } from "@/game/gameplay/score-board";

describe("score board", () => {
  it("accumulates score", () => {
    const board = createScoreBoard();
    const next = awardScore(board, 250);

    expect(next.total).toBe(250);
  });
});

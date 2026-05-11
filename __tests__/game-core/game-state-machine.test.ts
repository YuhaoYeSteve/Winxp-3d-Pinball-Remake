import { describe, expect, it } from "vitest";

import {
  createInitialGameState,
  reduceGameAction,
} from "@/game/gameplay/game-state-machine";

describe("game state machine", () => {
  it("moves from ready to serving when starting a game", () => {
    const ready = createInitialGameState();
    const serving = reduceGameAction(ready, "startGame");

    expect(ready.phase).toBe("ready");
    expect(serving.phase).toBe("serving");
    expect(serving.ballsRemaining).toBe(3);
  });

  it("moves to game-over when the last ball drains", () => {
    const state = {
      phase: "playing",
      score: 1200,
      ballsRemaining: 1,
      currentBall: 3,
    } as const;

    const next = reduceGameAction(state, "ball-drained");

    expect(next.phase).toBe("game-over");
  });
});

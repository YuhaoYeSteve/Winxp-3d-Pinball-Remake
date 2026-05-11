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
    expect(serving.score).toBe(0);
    expect(serving.currentBall).toBe(1);
  });

  it("enters ball-drained when a playing ball drains and balls remain", () => {
    const state = {
      phase: "playing",
      score: 1200,
      ballsRemaining: 3,
      currentBall: 1,
    } as const;

    const next = reduceGameAction(state, "ball-drained");

    expect(next.phase).toBe("ball-drained");
    expect(next.score).toBe(1200);
    expect(next.ballsRemaining).toBe(2);
    expect(next.currentBall).toBe(2);
  });

  it("ignores ball-drained outside the playing phase", () => {
    const ready = createInitialGameState();

    expect(reduceGameAction(ready, "ball-drained")).toEqual(ready);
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
    expect(next.score).toBe(1200);
  });

  it("accepts gameplay input actions at the reducer boundary and ignores non-lifecycle actions", () => {
    const ready = createInitialGameState();

    expect(reduceGameAction(ready, "leftFlipperPressed")).toEqual(ready);
  });
});

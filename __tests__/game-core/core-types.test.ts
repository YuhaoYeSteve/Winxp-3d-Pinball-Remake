import { describe, expect, it } from "vitest";

import type { GameEvent } from "@/game/types/core";

type Assert<T extends true> = T;
type IsExact<A, B> = (<T>() => T extends A ? 1 : 2) extends <
  T,
>() => T extends B ? 1 : 2
  ? (<T>() => T extends B ? 1 : 2) extends <T>() => T extends A ? 1 : 2
    ? true
    : false
  : false;

type BallDrainedEvent = Extract<GameEvent, { type: "ball-drained" }>;
type ZoneEnteredEvent = Extract<GameEvent, { type: "zone-entered" }>;

describe("GameEvent", () => {
  it("uses discriminated union members for drain and zone events", () => {
    const typeAssertions = {
      ballDrained: true as Assert<
        IsExact<
          BallDrainedEvent,
          {
            type: "ball-drained";
            entityId: string;
            drainZoneId: string;
          }
        >
      >,
      zoneEntered: true as Assert<
        IsExact<
          ZoneEnteredEvent,
          {
            type: "zone-entered";
            entityId: string;
            zoneId: string;
            zoneKind: "drain" | "trigger" | "score";
          }
        >
      >,
    };

    const event: GameEvent = {
      type: "ball-drained",
      entityId: "ball-1",
      drainZoneId: "drain-zone",
    };

    expect(typeAssertions.ballDrained).toBe(true);
    expect(typeAssertions.zoneEntered).toBe(true);
    expect(event.type).toBe("ball-drained");
  });
});

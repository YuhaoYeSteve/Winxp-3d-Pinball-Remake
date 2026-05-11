import { describe, expect, it } from "vitest";

import {
  mapKeyDownToAction,
  mapKeyUpToAction,
} from "@/game/input/input-mapper";

describe("input mapper", () => {
  it("maps gameplay keys to semantic actions", () => {
    expect(mapKeyDownToAction("z")).toBe("leftFlipperPressed");
    expect(mapKeyUpToAction("z")).toBe("leftFlipperReleased");
    expect(mapKeyDownToAction("/")).toBe("rightFlipperPressed");
    expect(mapKeyDownToAction(" ")).toBe("plungerPullStart");
    expect(mapKeyUpToAction(" ")).toBe("plungerRelease");
    expect(mapKeyDownToAction("F2")).toBe("startGame");
    expect(mapKeyDownToAction("F3")).toBe("pauseGame");
  });
});

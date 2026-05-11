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
    expect(mapKeyUpToAction("/")).toBe("rightFlipperReleased");
    expect(mapKeyDownToAction(" ")).toBe("plungerPullStart");
    expect(mapKeyUpToAction(" ")).toBe("plungerRelease");
    expect(mapKeyDownToAction("F2")).toBe("startGame");
    expect(mapKeyDownToAction("F3")).toBe("pauseGame");
  });

  it("normalizes key aliases to keep mappings stable across browsers", () => {
    expect(mapKeyDownToAction("Z")).toBe("leftFlipperPressed");
    expect(mapKeyUpToAction("Z")).toBe("leftFlipperReleased");
    expect(mapKeyDownToAction("Slash")).toBe("rightFlipperPressed");
    expect(mapKeyUpToAction("Slash")).toBe("rightFlipperReleased");
    expect(mapKeyDownToAction("Space")).toBe("plungerPullStart");
    expect(mapKeyUpToAction("Space")).toBe("plungerRelease");
    expect(mapKeyDownToAction("f2")).toBe("startGame");
    expect(mapKeyDownToAction("f3")).toBe("pauseGame");
  });

  it("returns null for unmapped input", () => {
    expect(mapKeyDownToAction("Enter")).toBeNull();
    expect(mapKeyUpToAction("Enter")).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { pinballPageContent } from "@/lib/pinball-content";

describe("pinballPageContent", () => {
  it("uses the real title, subtitle, and embed source", () => {
    expect(pinballPageContent.title).toBe("3D Pinball: Space Cadet");
    expect(pinballPageContent.subtitle).toBe(
      "The Windows pinball game bundled with Windows 95-XP, playable in your browser."
    );
    expect(pinballPageContent.embedSrc).toBe(
      "https://online-pinball.com/games/pinball/SpaceCadetPinball.html"
    );
  });

  it("contains the full control list", () => {
    expect(pinballPageContent.controlItems).toHaveLength(8);
    expect(pinballPageContent.controlItems[0]).toEqual({
      keyLabel: "Z",
      action: "Left Flipper",
    });
    expect(pinballPageContent.controlItems[7]).toEqual({
      keyLabel: "F3",
      action: "Pause",
    });
  });
});

import { describe, expect, it } from "vitest";
import { pinballPageContent } from "@/lib/pinball-content";

describe("pinballPageContent", () => {
  it("uses the local runtime title and subtitle contract", () => {
    expect(pinballPageContent.title).toBe("3D Pinball: Space Cadet");
    expect(pinballPageContent.subtitle).toBe(
      "A local Space Cadet game core experiment focused on physics, flippers, and the main table area."
    );
    expect("embedSrc" in pinballPageContent).toBe(false);
    expect("embedTitle" in pinballPageContent).toBe(false);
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

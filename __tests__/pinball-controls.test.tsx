import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PinballControls } from "@/components/pinball-controls";
import { pinballPageContent } from "@/lib/pinball-content";

const expectedControlMappings = [
  ["Z", "Left Flipper"],
  ["/", "Right Flipper"],
  ["Space", "Launch Ball / Plunger"],
  ["X", "Nudge Left"],
  [".", "Nudge Right"],
  ["Up Arrow", "Nudge Up"],
  ["F2", "New Game"],
  ["F3", "Pause"],
] as const;

describe("PinballControls", () => {
  it("locks the Controls heading copy and all 8 ordered key mappings", () => {
    render(
      <PinballControls
        heading={pinballPageContent.controlsHeading}
        items={pinballPageContent.controlItems}
      />
    );

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Controls",
      })
    ).toBeDefined();

    const list = screen.getByRole("list", {
      name: "Controls",
    });
    const entries = within(list).getAllByRole("listitem");

    expect(entries).toHaveLength(8);

    expectedControlMappings.forEach(([keyLabel, action], index) => {
      const entry = entries[index];

      expect(within(entry!).getByText(keyLabel)).toBeDefined();
      expect(within(entry!).getByText(action)).toBeDefined();
    });
  });

  it("uses a 3-column desktop grid before xl screens", () => {
    render(
      <PinballControls
        heading={pinballPageContent.controlsHeading}
        items={pinballPageContent.controlItems}
      />
    );

    expect(screen.getByRole("list", { name: "Controls" }).className).toContain(
      "lg:grid-cols-3"
    );
    expect(screen.getByRole("list", { name: "Controls" }).className).not.toContain(
      "xl:grid-cols-3"
    );
  });
});

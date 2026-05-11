import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PinballHero } from "@/components/pinball-hero";
import { pinballPageContent } from "@/lib/pinball-content";

describe("PinballHero", () => {
  it("renders the source labels, title, and subtitle in a readable text stack", () => {
    const { title, subtitle, labels } = pinballPageContent;

    const { container } = render(
      <PinballHero
        labels={labels}
        title={title}
        subtitle={subtitle}
      />
    );

    expect(screen.getByText(labels[0].text)).toBeDefined();
    expect(screen.getByText(labels[1].text)).toBeDefined();

    const heading = screen.getByRole("heading", {
      level: 1,
      name: title,
    });

    expect(heading).toBeDefined();
    expect(heading.className).toContain("font-bold");

    const subtitleText = screen.getByText(subtitle);
    expect(subtitleText).toBeDefined();
    expect(subtitleText.className).toContain("mt-2");

    const chips = container.querySelectorAll("span");
    expect(chips).toHaveLength(2);
    expect(chips[0]?.textContent).toBe(labels[0].text);
    expect(chips[1]?.textContent).toBe(labels[1].text);
  });
});

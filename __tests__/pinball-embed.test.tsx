import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PinballEmbed } from "@/components/pinball-embed";
import { pinballPageContent } from "@/lib/pinball-content";

describe("PinballEmbed", () => {
  it("shows a loading placeholder until the iframe finishes loading", () => {
    render(
      <PinballEmbed
        src={pinballPageContent.embedSrc}
        title={pinballPageContent.embedTitle}
      />
    );

    expect(screen.getByText("Loading game...")).toBeDefined();

    const iframe = screen.getByTitle(pinballPageContent.embedTitle);
    expect(iframe.className).toContain("opacity-0");

    fireEvent.load(iframe);

    expect(screen.queryByText("Loading game...")).toBeNull();
    expect(iframe.className).toContain("opacity-100");
  });

  it("replaces the iframe with an inline fallback when the embed errors", () => {
    render(
      <PinballEmbed
        src={pinballPageContent.embedSrc}
        title={pinballPageContent.embedTitle}
      />
    );

    fireEvent.error(screen.getByTitle(pinballPageContent.embedTitle));

    expect(screen.queryByTitle(pinballPageContent.embedTitle)).toBeNull();
    expect(screen.getByText("Unable to load the embedded game.")).toBeDefined();

    const fallbackLink = screen.getByRole("link", {
      name: "Open game in a new tab",
    });

    expect(fallbackLink.getAttribute("href")).toBe(pinballPageContent.embedSrc);
    expect(fallbackLink.getAttribute("target")).toBe("_blank");
  });
});

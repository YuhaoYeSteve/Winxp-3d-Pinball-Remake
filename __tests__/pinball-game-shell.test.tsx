import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PinballGameShell } from "@/components/pinball-game-shell";
import { pinballPageContent } from "@/lib/pinball-content";

const installMatchMedia = (matches: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

describe("PinballGameShell", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requests fullscreen from the desktop shell when the overlay button is pressed", () => {
    const fullscreenTargets: string[] = [];

    installMatchMedia(true);

    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      value: vi.fn(function (this: HTMLElement) {
        fullscreenTargets.push(this.dataset.testid ?? "");
        return Promise.resolve();
      }),
    });

    render(
      <PinballGameShell
        embedSrc={pinballPageContent.embedSrc}
        embedTitle={pinballPageContent.embedTitle}
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));

    expect(fullscreenTargets).toEqual(["desktop-game-shell"]);
  });

  it("renders only the desktop embed path when the desktop breakpoint matches", () => {
    installMatchMedia(true);

    render(
      <PinballGameShell
        embedSrc={pinballPageContent.embedSrc}
        embedTitle={pinballPageContent.embedTitle}
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    const desktopShell = screen.getByTestId("desktop-game-shell");
    const mobileShell = screen.queryByTestId("mobile-game-shell");

    expect(within(desktopShell).getByTitle(pinballPageContent.embedTitle)).toBeDefined();
    expect(screen.getAllByTitle(pinballPageContent.embedTitle)).toHaveLength(1);
    expect(
      mobileShell
        ? within(mobileShell).queryByTitle(pinballPageContent.embedTitle)
        : null
    ).toBeNull();
  });

  it("shows the mobile warning card first and mounts the mobile embed after Try Anyway", () => {
    installMatchMedia(false);

    render(
      <PinballGameShell
        embedSrc={pinballPageContent.embedSrc}
        embedTitle={pinballPageContent.embedTitle}
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    const mobileShell = screen.getByTestId("mobile-game-shell");
    const desktopShell = screen.queryByTestId("desktop-game-shell");

    expect(within(mobileShell).getByText("Best on Desktop")).toBeDefined();
    expect(
      within(mobileShell).getByText("Requires keyboard (Z, /, Space).")
    ).toBeDefined();
    expect(
      within(mobileShell).queryByTitle(pinballPageContent.embedTitle)
    ).toBeNull();
    expect(screen.queryByTitle(pinballPageContent.embedTitle)).toBeNull();
    expect(
      desktopShell
        ? within(desktopShell).queryByTitle(pinballPageContent.embedTitle)
        : null
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try Anyway" }));

    expect(within(mobileShell).queryByText("Best on Desktop")).toBeNull();
    expect(within(mobileShell).getByTitle(pinballPageContent.embedTitle)).toBeDefined();
    expect(screen.getAllByTitle(pinballPageContent.embedTitle)).toHaveLength(1);
  });

  it("renders a desktop shell placeholder on the server without mounting any iframe", () => {
    const markup = renderToStaticMarkup(
      <PinballGameShell
        embedSrc={pinballPageContent.embedSrc}
        embedTitle={pinballPageContent.embedTitle}
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    expect(markup).toContain('data-testid="desktop-game-shell"');
    expect(markup).toContain("Loading game...");
    expect(markup).not.toContain("<iframe");
  });
});

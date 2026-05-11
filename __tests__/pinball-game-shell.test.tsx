import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PinballGameShell } from "@/components/pinball-game-shell";
import * as gameRuntimeStoreModule from "@/game/render/game-runtime-store";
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
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Fullscreen" }));

    expect(fullscreenTargets).toEqual(["desktop-game-shell"]);
  });

  it("renders only the desktop local runtime path when the desktop breakpoint matches", () => {
    installMatchMedia(true);

    render(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    const desktopShell = screen.getByTestId("desktop-game-shell");
    const mobileShell = screen.queryByTestId("mobile-game-shell");

    expect(
      within(desktopShell).getByTestId("pinball-local-runtime")
    ).toBeDefined();
    expect(screen.getAllByTestId("pinball-local-runtime")).toHaveLength(1);
    expect(
      mobileShell
        ? within(mobileShell).queryByTestId("pinball-local-runtime")
        : null
    ).toBeNull();
    expect(screen.queryByTitle("Play 3D Pinball: Space Cadet")).toBeNull();
  });

  it("shows the mobile warning card first and mounts the local runtime after Try Anyway", () => {
    installMatchMedia(false);
    const createRuntimeStoreSpy = vi.spyOn(
      gameRuntimeStoreModule,
      "createGameRuntimeStore"
    );

    render(
      <PinballGameShell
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
      within(mobileShell).queryByTestId("pinball-local-runtime")
    ).toBeNull();
    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(0);
    expect(screen.queryAllByTestId("pinball-local-runtime")).toHaveLength(0);
    expect(screen.queryByTitle("Play 3D Pinball: Space Cadet")).toBeNull();
    expect(desktopShell).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Try Anyway" }));

    expect(within(mobileShell).queryByText("Best on Desktop")).toBeNull();
    expect(within(mobileShell).getByTestId("pinball-local-runtime")).toBeDefined();
    expect(createRuntimeStoreSpy).toHaveBeenCalledTimes(1);
    expect(screen.getAllByTestId("pinball-local-runtime")).toHaveLength(1);
  });

  it("renders a desktop shell placeholder on the server without mounting any iframe", () => {
    const markup = renderToStaticMarkup(
      <PinballGameShell
        mobileFallback={pinballPageContent.mobileFallback}
      />
    );

    expect(markup).toContain('data-testid="desktop-game-shell"');
    expect(markup).toContain('data-testid="desktop-runtime-placeholder"');
    expect(markup).toContain("Loading game...");
    expect(markup).not.toContain("Local Game Core");
    expect(markup).not.toContain("<iframe");
  });
});

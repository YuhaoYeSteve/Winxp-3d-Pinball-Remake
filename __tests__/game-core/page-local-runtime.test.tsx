import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";

const installDesktopMatchMedia = () => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: () => ({
      matches: true,
      media: "(min-width: 640px)",
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
};

describe("local runtime page", () => {
  it("renders the local pinball runtime instead of iframe embed copy", () => {
    installDesktopMatchMedia();
    render(<Home />);

    expect(screen.getByTestId("pinball-local-runtime")).toBeDefined();
    expect(screen.queryByTitle("Play 3D Pinball: Space Cadet")).toBeNull();
  });
});

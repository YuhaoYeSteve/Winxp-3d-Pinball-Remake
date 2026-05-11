import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";

describe("local runtime page", () => {
  it("renders the local pinball runtime instead of iframe embed copy", () => {
    render(<Home />);

    expect(screen.getByTestId("pinball-local-runtime")).toBeDefined();
    expect(screen.queryByTitle("Play 3D Pinball: Space Cadet")).toBeNull();
  });
});

import { describe, expect, it, vi } from "vitest";
import { pinballPageContent } from "@/lib/pinball-content";

vi.mock("next/font/google", () => ({
  Geist_Mono: () => ({ variable: "--font-geist-mono" }),
  Inter: () => ({ variable: "--font-inter" }),
}));

describe("layout metadata", () => {
  it("exports the shared metadata values used by the app layout", async () => {
    const [{ metadata }, { pageMetadata }] = await Promise.all([
      import("@/app/layout"),
      import("@/lib/page-metadata"),
    ]);

    expect(metadata).toBe(pageMetadata);
    expect(metadata).toMatchObject({
      title: pinballPageContent.title,
      description: pinballPageContent.subtitle,
    });
  });
});

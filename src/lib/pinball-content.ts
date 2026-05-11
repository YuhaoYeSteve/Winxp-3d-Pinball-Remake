import type { PinballPageContent } from "@/types/pinball";

export const pinballPageContent: PinballPageContent = {
  title: "3D Pinball: Space Cadet",
  subtitle:
    "A local Space Cadet game core experiment focused on physics, flippers, and the main table area.",
  labels: [
    { text: "Free", tone: "success" },
    { text: "Local Runtime", tone: "accent" },
  ],
  controlsHeading: "Controls",
  controlItems: [
    { keyLabel: "Z", action: "Left Flipper" },
    { keyLabel: "/", action: "Right Flipper" },
    { keyLabel: "Space", action: "Launch Ball / Plunger" },
    { keyLabel: "X", action: "Nudge Left" },
    { keyLabel: ".", action: "Nudge Right" },
    { keyLabel: "Up Arrow", action: "Nudge Up" },
    { keyLabel: "F2", action: "New Game" },
    { keyLabel: "F3", action: "Pause" },
  ],
  mobileFallback: {
    title: "Best on Desktop",
    description: "Requires keyboard (Z, /, Space).",
    ctaLabel: "Try Anyway",
    hint: "Or connect a Bluetooth keyboard",
  },
};

import type { PinballPageContent } from "@/types/pinball";

export const pinballPageContent: PinballPageContent = {
  title: "3D Pinball: Space Cadet",
  subtitle:
    "The Windows pinball game bundled with Windows 95-XP, playable in your browser.",
  labels: [
    { text: "Free", tone: "success" },
    { text: "Play in Browser", tone: "accent" },
  ],
  embedSrc: "https://online-pinball.com/games/pinball/SpaceCadetPinball.html",
  embedTitle: "Play 3D Pinball: Space Cadet",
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

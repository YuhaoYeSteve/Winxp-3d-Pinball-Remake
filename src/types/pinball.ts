export type PinballLabelTone = "success" | "accent";

export interface PinballLabel {
  text: string;
  tone: PinballLabelTone;
}

export interface PinballControlItem {
  keyLabel: string;
  action: string;
}

export interface PinballMobileFallback {
  title: string;
  description: string;
  ctaLabel: string;
  hint: string;
}

export interface PinballPageContent {
  title: string;
  subtitle: string;
  labels: PinballLabel[];
  embedSrc: string;
  embedTitle: string;
  controlsHeading: string;
  controlItems: PinballControlItem[];
  mobileFallback: PinballMobileFallback;
}

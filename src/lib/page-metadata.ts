import type { Metadata } from "next";
import { pinballPageContent } from "@/lib/pinball-content";

export const pageMetadata: Metadata = {
  title: pinballPageContent.title,
  description: pinballPageContent.subtitle,
};

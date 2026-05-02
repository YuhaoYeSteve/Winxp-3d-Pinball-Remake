import { PinballControls } from "@/components/pinball-controls";
import { PinballGameShell } from "@/components/pinball-game-shell";
import { PinballHero } from "@/components/pinball-hero";
import { pinballPageContent } from "@/lib/pinball-content";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col pb-8">
      <PinballHero
        labels={pinballPageContent.labels}
        title={pinballPageContent.title}
        subtitle={pinballPageContent.subtitle}
      />

      <PinballGameShell
        embedSrc={pinballPageContent.embedSrc}
        embedTitle={pinballPageContent.embedTitle}
        mobileFallback={pinballPageContent.mobileFallback}
      />

      <PinballControls
        heading={pinballPageContent.controlsHeading}
        items={pinballPageContent.controlItems}
      />
    </main>
  );
}

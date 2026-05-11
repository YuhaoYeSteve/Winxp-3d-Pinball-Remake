"use client";

import { useRef, useState } from "react";

import { PinballLocalCanvas } from "@/components/pinball-local-canvas";
import { cn } from "@/lib/utils";
import type { PinballMobileFallback } from "@/types/pinball";

const shellSurfaceClassName =
  "relative aspect-[4/3] overflow-hidden rounded-2xl bg-pinball-shell shadow-[var(--pinball-shell-shadow)]";

export interface PinballGameShellProps {
  mobileFallback: PinballMobileFallback;
  className?: string;
}

export function PinballGameShell({
  mobileFallback,
  className,
}: PinballGameShellProps) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [showMobileRuntime, setShowMobileRuntime] = useState(false);

  const handleFullscreen = () => {
    const shellElement = shellRef.current;

    if (!shellElement?.requestFullscreen) {
      return;
    }

    void shellElement.requestFullscreen().catch(() => undefined);
  };

  return (
    <section className={cn("w-full", className)}>
      <div className="hidden sm:block">
        <div
          className={shellSurfaceClassName}
          data-testid="desktop-game-shell"
          ref={shellRef}
        >
          <PinballLocalCanvas />

          <button
            className="absolute top-4 right-4 rounded-lg bg-black/80 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-black/90"
            onClick={handleFullscreen}
            type="button"
          >
            Fullscreen
          </button>
        </div>
      </div>

      <div className="sm:hidden">
        <div className={shellSurfaceClassName} data-testid="mobile-game-shell">
          {showMobileRuntime ? (
            <PinballLocalCanvas />
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-6 py-10 text-center">
              <div className="space-y-3">
                <h2 className="text-2xl leading-8 font-semibold text-white">
                  {mobileFallback.title}
                </h2>
                <p className="text-sm leading-6 text-white/70">
                  {mobileFallback.description}
                </p>
              </div>

              <button
                className="mt-6 inline-flex items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-white/90"
                onClick={() => setShowMobileRuntime(true)}
                type="button"
              >
                {mobileFallback.ctaLabel}
              </button>

              <p className="mt-3 text-sm leading-6 text-white/55">
                {mobileFallback.hint}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

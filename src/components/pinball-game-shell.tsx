"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { PinballLocalCanvas } from "@/components/pinball-local-canvas";
import { createGameRuntimeStore } from "@/game/render/game-runtime-store";
import { cn } from "@/lib/utils";
import type { PinballMobileFallback } from "@/types/pinball";

const shellSurfaceClassName =
  "relative aspect-[4/3] overflow-hidden rounded-2xl bg-pinball-shell shadow-[var(--pinball-shell-shadow)]";
const desktopBreakpointQuery = "(min-width: 640px)";

const getDesktopSnapshot = () => {
  if (typeof window === "undefined") {
    return false;
  }

  if (typeof window.matchMedia === "function") {
    return window.matchMedia(desktopBreakpointQuery).matches;
  }

  return window.innerWidth >= 640;
};

const subscribeToViewport = (onStoreChange: () => void) => {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  if (typeof window.matchMedia === "function") {
    const mediaQueryList = window.matchMedia(desktopBreakpointQuery);
    const handleChange = () => onStoreChange();

    if (typeof mediaQueryList.addEventListener === "function") {
      mediaQueryList.addEventListener("change", handleChange);
    } else {
      mediaQueryList.addListener(handleChange);
    }

    return () => {
      if (typeof mediaQueryList.removeEventListener === "function") {
        mediaQueryList.removeEventListener("change", handleChange);
      } else {
        mediaQueryList.removeListener(handleChange);
      }
    };
  }

  window.addEventListener("resize", onStoreChange);

  return () => {
    window.removeEventListener("resize", onStoreChange);
  };
};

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
  const isDesktop = useSyncExternalStore(
    subscribeToViewport,
    getDesktopSnapshot,
    () => false
  );
  const shouldRenderRuntime = isDesktop || showMobileRuntime;
  const runtime = useMemo(() => {
    if (!shouldRenderRuntime) {
      return null;
    }

    return createGameRuntimeStore();
  }, [shouldRenderRuntime]);

  useEffect(() => {
    if (!runtime) {
      return;
    }

    runtime.start();
    return () => {
      runtime.dispose();
    };
  }, [runtime]);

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
          {isDesktop && runtime ? (
            <PinballLocalCanvas runtime={runtime} />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center bg-pinball-shell text-sm text-white/60"
              data-testid="desktop-runtime-placeholder"
            >
              Loading game...
            </div>
          )}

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
          {!isDesktop && showMobileRuntime && runtime ? (
            <PinballLocalCanvas runtime={runtime} />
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

"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

export interface PinballEmbedProps {
  src: string;
  title: string;
  className?: string;
  mountIframe?: boolean;
}

export function PinballEmbed({
  src,
  title,
  className,
  mountIframe = true,
}: PinballEmbedProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoad = () => {
    setHasError(false);
    setIsLoading(false);
  };

  const handleError = () => {
    setHasError(true);
    setIsLoading(false);
  };

  if (hasError) {
    return (
      <div
        className={cn(
          "flex h-full min-h-0 flex-col items-center justify-center gap-4 bg-pinball-shell px-6 py-10 text-center",
          className
        )}
      >
        <div className="space-y-2">
          <p className="text-lg font-semibold text-white">
            Unable to load the embedded game.
          </p>
          <p className="text-sm leading-6 text-white/70">
            The iframe did not finish loading inside this shell.
          </p>
        </div>

        <a
          className="inline-flex items-center justify-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-white/90"
          href={src}
          rel="noreferrer"
          target="_blank"
        >
          Open game in a new tab
        </a>
      </div>
    );
  }

  return (
    <div className={cn("relative h-full w-full bg-pinball-shell", className)}>
      {isLoading ? (
        <div className="absolute inset-0 flex items-center justify-center bg-pinball-shell text-sm font-medium text-white/80">
          Loading game...
        </div>
      ) : null}

      {mountIframe ? (
        <iframe
          allowFullScreen
          className={cn(
            "h-full w-full border-0 transition-opacity duration-300",
            isLoading ? "opacity-0" : "opacity-100"
          )}
          onError={handleError}
          onErrorCapture={handleError}
          onLoad={handleLoad}
          src={src}
          title={title}
        />
      ) : null}
    </div>
  );
}

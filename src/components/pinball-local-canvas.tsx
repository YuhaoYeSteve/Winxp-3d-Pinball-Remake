"use client";

import { useSyncExternalStore } from "react";

import type { GameRuntimeStore } from "@/game/render/game-runtime-store";
import { cn } from "@/lib/utils";

export interface PinballLocalCanvasProps {
  runtime: GameRuntimeStore;
  className?: string;
}

export function PinballLocalCanvas({
  runtime,
  className,
}: PinballLocalCanvasProps) {
  const snapshot = useSyncExternalStore(
    runtime.subscribe,
    runtime.getSnapshot,
    runtime.getSnapshot
  );

  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-pinball-shell text-white",
        className
      )}
      data-testid="pinball-local-runtime"
    >
      <div className="px-6 text-center">
        <p className="text-lg font-semibold">Local Game Core</p>
        <p className="mt-2 text-sm text-white/70">
          Phase: {snapshot.game.phase}
        </p>
        <p className="mt-1 text-xs tracking-[0.12em] text-white/45 uppercase">
          Ball {snapshot.game.currentBall} · {snapshot.game.ballsRemaining} lives
          queued
        </p>
      </div>
    </div>
  );
}

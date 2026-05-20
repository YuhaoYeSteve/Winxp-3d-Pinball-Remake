"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { attachKeyboardController } from "@/game/input/keyboard-controller";
import type { GameRuntimeStore } from "@/game/render/game-runtime-store";
import { cn } from "@/lib/utils";

export interface PinballLocalCanvasProps {
  runtime: GameRuntimeStore;
  className?: string;
}

interface CanvasSurfaceSize {
  width: number;
  height: number;
  devicePixelRatio: number;
}

const fallbackCanvasSize: CanvasSurfaceSize = {
  width: 500,
  height: 700,
  devicePixelRatio: 1,
};

export function PinballLocalCanvas({
  runtime,
  className,
}: PinballLocalCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [surfaceSize, setSurfaceSize] =
    useState<CanvasSurfaceSize>(fallbackCanvasSize);
  const snapshot = useSyncExternalStore(
    runtime.subscribe,
    runtime.getSnapshot,
    runtime.getSnapshot
  );
  const focusRuntimeSurface = useCallback(() => {
    surfaceRef.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    const surface = surfaceRef.current;

    if (!surface) {
      return;
    }

    const measureSurface = () => {
      const rect = surface.getBoundingClientRect();
      const nextSize = {
        width: Math.max(
          1,
          rect.width || surface.clientWidth || fallbackCanvasSize.width
        ),
        height: Math.max(
          1,
          rect.height || surface.clientHeight || fallbackCanvasSize.height
        ),
        devicePixelRatio: Math.max(1, window.devicePixelRatio || 1),
      };

      setSurfaceSize((currentSize) => {
        if (
          currentSize.width === nextSize.width &&
          currentSize.height === nextSize.height &&
          currentSize.devicePixelRatio === nextSize.devicePixelRatio
        ) {
          return currentSize;
        }

        return nextSize;
      });
    };

    measureSurface();

    if (typeof ResizeObserver === "function") {
      const resizeObserver = new ResizeObserver(measureSurface);
      resizeObserver.observe(surface);

      return () => {
        resizeObserver.disconnect();
      };
    }

    window.addEventListener("resize", measureSurface);

    return () => {
      window.removeEventListener("resize", measureSurface);
    };
  }, []);

  useEffect(() => {
    const surface = surfaceRef.current;

    if (!surface) {
      return;
    }

    focusRuntimeSurface();

    return attachKeyboardController(surface, runtime);
  }, [focusRuntimeSurface, runtime]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    const width = surfaceSize.width;
    const height = surfaceSize.height;
    const backingWidth = Math.round(width * surfaceSize.devicePixelRatio);
    const backingHeight = Math.round(height * surfaceSize.devicePixelRatio);

    if (canvas.width !== backingWidth) {
      canvas.width = backingWidth;
    }

    if (canvas.height !== backingHeight) {
      canvas.height = backingHeight;
    }

    context.setTransform(
      surfaceSize.devicePixelRatio,
      0,
      0,
      surfaceSize.devicePixelRatio,
      0,
      0
    );

    const scale = Math.min(
      width / snapshot.table.width,
      height / snapshot.table.height
    );
    const offsetX = (width - snapshot.table.width * scale) / 2;
    const offsetY = (height - snapshot.table.height * scale) / 2;
    const toCanvasX = (x: number) => offsetX + x * scale;
    const toCanvasY = (y: number) => offsetY + y * scale;

    context.clearRect(0, 0, width, height);
    context.fillStyle = "#08111f";
    context.fillRect(0, 0, width, height);

    context.strokeStyle = "#344863";
    context.lineWidth = 2;
    context.strokeRect(
      offsetX,
      offsetY,
      snapshot.table.width * scale,
      snapshot.table.height * scale
    );

    for (const body of snapshot.staticBodies) {
      context.save();
      context.translate(toCanvasX(body.x), toCanvasY(body.y));
      context.rotate(body.angle ?? 0);
      context.fillStyle =
        body.kind === "drain"
          ? "#7f1d1d"
          : body.kind === "ballpath"
            ? "#1d4ed8"
            : "#26364a";
      context.fillRect(
        (-body.width / 2) * scale,
        (-body.height / 2) * scale,
        body.width * scale,
        body.height * scale
      );
      context.restore();
    }

    for (const trigger of snapshot.pathTriggers) {
      context.strokeStyle = trigger.isActive ? "#facc15" : "#0ea5e9";
      context.lineWidth = trigger.isActive ? 3 : 1;
      context.strokeRect(
        toCanvasX(trigger.x),
        toCanvasY(trigger.y),
        trigger.width * scale,
        trigger.height * scale
      );
    }

    for (const flipper of snapshot.flippers) {
      context.save();
      context.translate(toCanvasX(flipper.position.x), toCanvasY(flipper.position.y));
      context.rotate(flipper.angle);
      context.fillStyle = flipper.isPressed ? "#f8fafc" : "#94a3b8";
      context.fillRect(
        (-flipper.length / 2) * scale,
        (-flipper.width / 2) * scale,
        flipper.length * scale,
        flipper.width * scale
      );
      context.restore();
    }

    if (snapshot.ball) {
      context.beginPath();
      context.fillStyle = "#facc15";
      context.arc(
        toCanvasX(snapshot.ball.position.x),
        toCanvasY(snapshot.ball.position.y),
        snapshot.ball.radius * scale,
        0,
        Math.PI * 2
      );
      context.fill();
    }

    context.fillStyle = "#38bdf8";
    context.fillRect(
      toCanvasX(snapshot.table.width - 72),
      toCanvasY(snapshot.table.height - 160),
      12,
      Math.max(8, snapshot.plunger.pullAmount * scale)
    );
  }, [snapshot, surfaceSize]);

  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center bg-pinball-shell text-white outline-none",
        className
      )}
      data-testid="pinball-local-runtime"
      onPointerDown={focusRuntimeSurface}
      ref={surfaceRef}
      tabIndex={0}
    >
      <canvas
        aria-label="Local pinball playfield"
        className="h-full w-full"
        data-testid="pinball-playfield-canvas"
        height={700}
        ref={canvasRef}
        width={500}
      />
      <div className="pointer-events-none absolute top-4 left-4 rounded-lg bg-black/60 px-3 py-2 text-xs">
        <p className="font-semibold">Phase: {snapshot.game.phase}</p>
        <p className="mt-1 text-white/70">
          Ball {snapshot.game.currentBall} · {snapshot.game.ballsRemaining} lives
          queued
        </p>
        <p className="mt-1 text-sky-100">
          Score: {snapshot.scoreBoard.score}
        </p>
        {snapshot.scoreBoard.combo > 0 ? (
          <p className="mt-1 text-amber-300">
            Combo x{snapshot.scoreBoard.comboMultiplier.toFixed(1)}
          </p>
        ) : null}
        {snapshot.scoreBoard.litTargets.length > 0 ? (
          <p className="mt-1 text-emerald-300">
            Lit: {snapshot.scoreBoard.litTargets.join(", ")}
          </p>
        ) : null}
        {snapshot.lastPathEvent ? (
          <p className="mt-1 text-sky-200">
            Path: {snapshot.lastPathEvent.id}
          </p>
        ) : null}
      </div>
    </div>
  );
}

import {
  createPinballEngine,
  type PinballEngine,
  type PinballRenderSnapshot,
} from "@/game/engine/pinball-engine";
import { engineDefaults } from "@/game/config/engine-defaults";
import type { GameStateAction } from "@/game/gameplay/game-state-machine";

export interface GameRuntimeStore {
  engine: PinballEngine;
  start(): void;
  dispose(): void;
  subscribe(listener: () => void): () => void;
  getSnapshot(): PinballRenderSnapshot;
  dispatch(action: GameStateAction): void;
}

export function createGameRuntimeStore(): GameRuntimeStore {
  const engine = createPinballEngine();
  const listeners = new Set<() => void>();
  let snapshot = engine.getSnapshot();
  let isDisposed = false;
  let hasStarted = false;
  let frameId: number | null = null;
  let lastFrameTime: number | null = null;
  let accumulatorMs = 0;

  const emitChange = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const syncSnapshot = () => {
    snapshot = engine.getSnapshot();
  };

  const tick = (timestamp: number) => {
    if (isDisposed || !hasStarted) {
      return;
    }

    if (lastFrameTime === null) {
      lastFrameTime = timestamp;
    }

    accumulatorMs += Math.min(timestamp - lastFrameTime, 100);
    lastFrameTime = timestamp;

    while (accumulatorMs >= engineDefaults.fixedDeltaMs) {
      engine.step(engineDefaults.fixedDeltaMs);
      accumulatorMs -= engineDefaults.fixedDeltaMs;
    }

    syncSnapshot();
    emitChange();
    frameId = requestAnimationFrame(tick);
  };

  return {
    engine,
    start() {
      if (isDisposed || hasStarted) {
        return;
      }

      hasStarted = true;
      syncSnapshot();
      emitChange();
      frameId = requestAnimationFrame(tick);
    },
    dispose() {
      if (isDisposed) {
        return;
      }

      isDisposed = true;
      hasStarted = false;

      if (frameId !== null) {
        cancelAnimationFrame(frameId);
        frameId = null;
      }

      listeners.clear();
    },
    subscribe(listener) {
      if (isDisposed) {
        return () => undefined;
      }

      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return snapshot;
    },
    dispatch(action) {
      if (isDisposed) {
        return;
      }

      engine.dispatch(action);
      syncSnapshot();
      emitChange();
    },
  };
}

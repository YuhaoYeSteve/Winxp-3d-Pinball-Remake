import {
  createPinballEngine,
  type PinballEngine,
  type PinballRenderSnapshot,
} from "@/game/engine/pinball-engine";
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

  const emitChange = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const syncSnapshot = () => {
    snapshot = engine.getSnapshot();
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
    },
    dispose() {
      if (isDisposed) {
        return;
      }

      isDisposed = true;
      hasStarted = false;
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

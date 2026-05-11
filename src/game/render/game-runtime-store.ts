import { createPinballEngine, type PinballEngine } from "@/game/engine/pinball-engine";
import type {
  GameStateAction,
  GameStateSnapshot,
} from "@/game/gameplay/game-state-machine";

export interface GameRuntimeStore {
  engine: PinballEngine;
  subscribe(listener: () => void): () => void;
  getSnapshot(): GameStateSnapshot;
  dispatch(action: GameStateAction): void;
}

export function createGameRuntimeStore(): GameRuntimeStore {
  const engine = createPinballEngine();
  const listeners = new Set<() => void>();
  let snapshot = engine.getSnapshot();

  const emitChange = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  return {
    engine,
    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot() {
      return snapshot;
    },
    dispatch(action) {
      engine.dispatch(action);
      snapshot = engine.getSnapshot();
      emitChange();
    },
  };
}

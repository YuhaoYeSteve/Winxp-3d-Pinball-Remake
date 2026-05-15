import type { GameStateAction } from "@/game/gameplay/game-state-machine";
import {
  mapKeyDownToAction,
  mapKeyUpToAction,
} from "@/game/input/input-mapper";

export interface KeyboardControllerTarget {
  addEventListener(
    type: "keydown" | "keyup",
    listener: (event: KeyboardEvent) => void
  ): void;
  removeEventListener(
    type: "keydown" | "keyup",
    listener: (event: KeyboardEvent) => void
  ): void;
}

export interface KeyboardControllerStore {
  dispatch(action: GameStateAction): void;
}

export function attachKeyboardController(
  target: KeyboardControllerTarget,
  store: KeyboardControllerStore
): () => void {
  const handleKeyDown = (event: KeyboardEvent) => {
    const action = mapKeyDownToAction(event.key);

    if (!action) {
      return;
    }

    event.preventDefault();
    if (event.repeat) {
      return;
    }

    store.dispatch(action);
  };

  const handleKeyUp = (event: KeyboardEvent) => {
    const action = mapKeyUpToAction(event.key);

    if (!action) {
      return;
    }

    event.preventDefault();
    store.dispatch(action);
  };

  target.addEventListener("keydown", handleKeyDown);
  target.addEventListener("keyup", handleKeyUp);

  return () => {
    target.removeEventListener("keydown", handleKeyDown);
    target.removeEventListener("keyup", handleKeyUp);
  };
}

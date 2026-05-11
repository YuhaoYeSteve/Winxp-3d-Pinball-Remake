import {
  createInitialGameState,
  reduceGameAction,
  type GameStateAction,
  type GameStateSnapshot,
} from "@/game/gameplay/game-state-machine";

export interface PinballEngine {
  dispatch(action: GameStateAction): void;
  getSnapshot(): GameStateSnapshot;
}

export function createPinballEngine(): PinballEngine {
  let state = createInitialGameState();

  return {
    dispatch(action) {
      state = reduceGameAction(state, action);
    },
    getSnapshot() {
      return { ...state };
    },
  };
}

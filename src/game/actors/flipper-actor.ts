export interface FlipperActor {
  id: string;
  setPressed(value: boolean): void;
  isPressed(): boolean;
}

export function createFlipperActor(id: string): FlipperActor {
  let pressed = false;

  return {
    id,
    setPressed(value) {
      pressed = value;
    },
    isPressed() {
      return pressed;
    },
  };
}

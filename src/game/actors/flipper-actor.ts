export interface FlipperActor {
  id: string;
  side: "left" | "right";
  setPressed(value: boolean): void;
  isPressed(): boolean;
}

export function createFlipperActor(
  id: string,
  side: "left" | "right"
): FlipperActor {
  let pressed = false;

  return {
    id,
    side,
    setPressed(value) {
      pressed = value;
    },
    isPressed() {
      return pressed;
    },
  };
}

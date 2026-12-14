export interface InteractEdgeResult {
  justPressed: boolean;
  holding: boolean;
}

export function detectInteractEdge(wasPressed: boolean, isPressed: boolean): InteractEdgeResult {
  return {
    justPressed: !wasPressed && isPressed,
    holding: isPressed,
  };
}

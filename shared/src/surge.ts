export interface ManaSurgeState {
  active: boolean;
  remainingSeconds: number;
  progressSeconds: number;
  requiredSeconds: number;
  eastHolding: boolean;
  westHolding: boolean;
}

export type ManaSurgeOutcome = "none" | "stabilized" | "exploded";

export function createIdleSurge(requiredSeconds = 2): ManaSurgeState {
  return {
    active: false,
    remainingSeconds: 0,
    progressSeconds: 0,
    requiredSeconds,
    eastHolding: false,
    westHolding: false,
  };
}

export function triggerManaSurge(durationSeconds = 12, requiredSeconds = 2): ManaSurgeState {
  return {
    active: true,
    remainingSeconds: durationSeconds,
    progressSeconds: 0,
    requiredSeconds,
    eastHolding: false,
    westHolding: false,
  };
}

export function tickManaSurge(
  state: ManaSurgeState,
  dtSeconds: number,
  eastHolding: boolean,
  westHolding: boolean,
): { state: ManaSurgeState; outcome: ManaSurgeOutcome } {
  if (!state.active) {
    return { state, outcome: "none" };
  }

  const remainingSeconds = Math.max(0, state.remainingSeconds - dtSeconds);
  const progressSeconds =
    eastHolding && westHolding ? state.progressSeconds + dtSeconds : state.progressSeconds;

  if (progressSeconds >= state.requiredSeconds) {
    return { state: createIdleSurge(state.requiredSeconds), outcome: "stabilized" };
  }

  if (remainingSeconds <= 0) {
    return { state: createIdleSurge(state.requiredSeconds), outcome: "exploded" };
  }

  return {
    state: {
      ...state,
      remainingSeconds,
      progressSeconds,
      eastHolding,
      westHolding,
    },
    outcome: "none",
  };
}

export interface WorkshopScoreState {
  gold: number;
  stability: number;
  maxStability: number;
  streak: number;
}

export const STREAK_STEP_GOLD = 15;
export const MAX_STREAK_BONUS_STEPS = 5;

export function applyOverboilPenalty(state: WorkshopScoreState): WorkshopScoreState {
  return {
    ...state,
    stability: Math.max(0, state.stability - 1),
    streak: 0,
  };
}

export function applyOrderSuccess(state: WorkshopScoreState, baseGold: number): WorkshopScoreState {
  const nextStreak = state.streak + 1;
  const bonus = Math.min(nextStreak - 1, MAX_STREAK_BONUS_STEPS) * STREAK_STEP_GOLD;
  return {
    ...state,
    gold: state.gold + baseGold + bonus,
    streak: nextStreak,
  };
}

export function applySurgeBonus(state: WorkshopScoreState, bonusGold = 50): WorkshopScoreState {
  return {
    ...state,
    gold: state.gold + bonusGold,
    stability: Math.min(state.maxStability, state.stability + 1),
  };
}

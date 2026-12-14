export const FAST_DELIVERY_THRESHOLD = 0.5;
export const FAST_DELIVERY_BONUS = 20;

export function computeSpeedBonus(remainingSeconds: number, maxSeconds: number): number {
  if (maxSeconds <= 0) return 0;
  return remainingSeconds / maxSeconds > FAST_DELIVERY_THRESHOLD ? FAST_DELIVERY_BONUS : 0;
}

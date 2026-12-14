export interface RoundSummaryInput {
  phase: "victory" | "defeat";
  gold: number;
  targetGold: number;
  potionsDelivered: number;
  surgesStabilized: number;
}

export interface FormattedEndSummary {
  headline: string;
  subtitle: string;
  stats: string[];
}

export function formatEndSummary(input: RoundSummaryInput): FormattedEndSummary {
  const won = input.phase === "victory";
  return {
    headline: won ? "Workshop Victory!" : "Workshop Overrun",
    subtitle: won
      ? "Your crew hit the gold quota together."
      : "Stability ran out or time expired before reaching the quota.",
    stats: [
      `Gold: ${input.gold} / ${input.targetGold}`,
      `Potions Delivered: ${input.potionsDelivered}`,
      `Mana Surges Stabilized: ${input.surgesStabilized}`,
    ],
  };
}

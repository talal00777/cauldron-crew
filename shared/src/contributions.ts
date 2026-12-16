export interface PlayerContribution {
  prepped: number;
  delivered: number;
  surgesHelped: number;
}

export type ContributionKind = keyof PlayerContribution;

export function createContribution(): PlayerContribution {
  return { prepped: 0, delivered: 0, surgesHelped: 0 };
}

export function recordContribution(
  current: PlayerContribution,
  kind: ContributionKind,
): PlayerContribution {
  return {
    ...current,
    [kind]: current[kind] + 1,
  };
}

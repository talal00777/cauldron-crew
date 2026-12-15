export function getStreakMilestone(streak: number): string | null {
  if (streak === 3) return "3x Team Synergy!";
  if (streak === 5) return "5x Master Alchemists!";
  return null;
}

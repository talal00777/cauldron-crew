import { MAX_PLAYERS, MIN_PLAYERS, type Wing } from "@cauldron-crew/shared";

export interface LobbyPlayerSummary {
  id: string;
  name: string;
  wing: Wing;
  isBot: boolean;
}

export interface LobbyControlsState {
  canAddBot: boolean;
  canRemoveBot: boolean;
  canStart: boolean;
  startHint: string;
}

export function computeLobbyControls(
  players: readonly LobbyPlayerSummary[],
  isHost: boolean,
): LobbyControlsState {
  const hasBot = players.some((p) => p.isBot);
  const hasEast = players.some((p) => p.wing === "east");
  const hasWest = players.some((p) => p.wing === "west");
  const enough = players.length >= MIN_PLAYERS;

  let startHint = "Ready to start!";
  if (!enough)
    startHint = `Need at least ${MIN_PLAYERS} players (invite a friend or click Add Bot).`;
  else if (!hasEast || !hasWest) startHint = "Assign at least one player to East and one to West.";

  return {
    canAddBot: isHost && players.length < MAX_PLAYERS,
    canRemoveBot: isHost && hasBot,
    canStart: isHost && enough && hasEast && hasWest,
    startHint,
  };
}

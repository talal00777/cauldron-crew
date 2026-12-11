import { GAME_NAME, MAX_PLAYERS, MIN_PLAYERS } from "@cauldron-crew/shared";

const root = document.getElementById("app");
if (root) {
  root.textContent = `${GAME_NAME} (${MIN_PLAYERS}-${MAX_PLAYERS} players) — client scaffold ready.`;
}

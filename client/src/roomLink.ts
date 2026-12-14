const ROOM_CODE_RE = /^[A-Z0-9]{4,8}$/;

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function isValidRoomCode(raw: string): boolean {
  return ROOM_CODE_RE.test(normalizeRoomCode(raw));
}

export function extractRoomCodeFromSearch(search: string): string | null {
  const params = new URLSearchParams(search);
  const candidate = params.get("room");
  if (!candidate) return null;
  const normalized = normalizeRoomCode(candidate);
  return isValidRoomCode(normalized) ? normalized : null;
}

export function buildInviteUrl(origin: string, pathname: string, roomCode: string): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const cleanPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${cleanOrigin}${cleanPath}?room=${encodeURIComponent(normalizeRoomCode(roomCode))}`;
}

export function buildWsEndpoint(locationLike: { protocol: string; host: string }): string {
  const wsProto = locationLike.protocol === "https:" ? "wss:" : "ws:";
  return `${wsProto}//${locationLike.host}`;
}

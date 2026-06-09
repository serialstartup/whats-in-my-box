// Module-level session: tracks the current user's player ID within a game session.
// Set once at room create/join time; read by the game screen to determine role.
let _myPlayerId: string | null = null;

export function setMyPlayerId(id: string) {
  _myPlayerId = id;
}

export function getMyPlayerId(): string | null {
  return _myPlayerId;
}

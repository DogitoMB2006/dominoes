import type { End, GameDelta, GameSnapshot, TileCode } from '../engine/types'

/**
 * The only door between the table and the network. Today Supabase RPC + Realtime;
 * a Colyseus or plain WebSocket backend only needs another implementation of this.
 */
export interface GameTransport {
  snapshot(gameId: string): Promise<GameSnapshot>
  play(gameId: string, tile: TileCode, end: End, expectedVersion: number): Promise<GameDelta>
  nextHand(gameId: string, expectedVersion: number): Promise<GameDelta>
  forfeit(gameId: string): Promise<boolean>
  /** asks the server to move on; it only does so when its own clock says time is up */
  expireTurn(gameId: string): Promise<void>
  takeControl(gameId: string): Promise<GameDelta>
  /** final screen of a match that ended while this player was not there */
  savedResult(): Promise<GameSnapshot | null>
  clearResult(gameId: string): Promise<void>
  stopWatching(roomId: string): Promise<void>
  subscribe(gameId: string, handlers: { onDelta: (d: GameDelta) => void; onSubscribed: () => void }): () => void
}

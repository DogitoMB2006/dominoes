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
  leaveForfeitedMatch(gameId: string): Promise<void>
  subscribe(gameId: string, handlers: { onDelta: (d: GameDelta) => void; onSubscribed: () => void }): () => void
}

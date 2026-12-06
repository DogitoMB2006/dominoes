import type { End, Seat, TileCode } from './types'

// UI-side mirror of the server's checks, used only to highlight and route moves.
// The database (play_tile) remains the authority.

export const hi = (t: TileCode) => Math.floor(t / 10)
export const lo = (t: TileCode) => t % 10
export const isDouble = (t: TileCode) => hi(t) === lo(t)
export const pips = (t: TileCode) => hi(t) + lo(t)

const fits = (t: TileCode, end: number | null) => end === null || hi(t) === end || lo(t) === end

/** Ends a tile can go on; empty board means anywhere (reported as 'right'). */
export function legalEnds(t: TileCode, ends: [number | null, number | null], forced: TileCode | null): End[] {
  if (forced !== null && t !== forced) return []
  const [l, r] = ends
  if (l === null) return ['right']
  const out: End[] = []
  if (fits(t, l)) out.push('left')
  if (fits(t, r)) out.push('right')
  return out
}

export const teamOf = (seat: Seat) => seat % 2

/** Visual position around the table, counter-clockwise from me: 0 bottom, 1 right, 2 top, 3 left. */
export function visualPosition(seat: Seat, mySeat: Seat, players: number): 0 | 1 | 2 | 3 {
  const rel = (seat - mySeat + players) % players
  if (players === 2) return rel === 0 ? 0 : 2
  return rel as 0 | 1 | 2 | 3
}

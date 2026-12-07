import { create } from 'zustand'
import type { GameDelta, GameSnapshot, Placement } from '../engine/types'

/** Mirror of the server's authoritative state. Only the session hook writes here. */
interface GameState {
  snap: GameSnapshot | null
  unavailable: boolean
}

export const useGameStore = create<GameState>(() => ({ snap: null, unavailable: false }))

export function setSnapshot(snap: GameSnapshot) {
  useGameStore.setState({ snap, unavailable: false })
}

export function clearGame() {
  useGameStore.setState({ snap: null, unavailable: false })
}

/**
 * Applies a broadcast delta in order. 'resync' means a gap or an event whose data
 * (a new deal) only the snapshot carries.
 */
export function applyDelta(d: GameDelta): 'applied' | 'ignored' | 'resync' {
  const snap = useGameStore.getState().snap
  if (!snap || d.duplicate || d.v <= snap.v) return 'ignored'
  if (d.v !== snap.v + 1) return 'resync'

  let board = snap.board
  let myTiles = snap.myTiles
  let lastHand = snap.lastHand
  let needsSnapshot = false
  for (const e of d.ev) {
    if (e.k === 'play') {
      const p: Placement = { t: e.t, s: e.seat, a: e.a, b: e.b, o: e.o }
      board = e.end === 'left' ? [p, ...board] : [...board, p]
      if (e.seat === snap.mySeat) myTiles = myTiles.filter((t) => t !== e.t)
    } else if (e.k === 'hand_end') {
      lastHand = e
    } else if (e.k === 'deal') {
      needsSnapshot = true
    }
  }

  const scoreWinner = d.scores.indexOf(Math.max(...d.scores))
  const matchWinner = lastHand?.reason === 'forfeit' ? lastHand.winnerTeam : scoreWinner
  useGameStore.setState({
    snap: {
      ...snap,
      v: d.v,
      board,
      myTiles,
      lastHand,
      turn: d.turn,
      counts: d.counts,
      scores: d.scores,
      status: d.status,
      ends: d.ends,
      forcedTile: null,
      winnerTeam: d.status === 'finished' ? matchWinner : snap.winnerTeam,
    },
  })
  return needsSnapshot ? 'resync' : 'applied'
}

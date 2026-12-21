import { create } from 'zustand'
import type { GameDelta, GameSnapshot, Placement } from '../engine/types'

/** Mirror of the server's authoritative state. Only the session hook writes here. */
interface GameState {
  snap: GameSnapshot | null
  unavailable: boolean
  /** the current deadline on this device's clock */
  endsAt: number | null
}

const deadline = (left: number | null) => (left === null ? null : Date.now() + left)

export const useGameStore = create<GameState>(() => ({ snap: null, unavailable: false, endsAt: null }))

export function setSnapshot(snap: GameSnapshot) {
  useGameStore.setState({ snap, unavailable: false, endsAt: deadline(snap.left) })
}

export function clearGame() {
  useGameStore.setState({ snap: null, unavailable: false, endsAt: null })
}

/**
 * Applies a broadcast delta in order. 'resync' means a gap or an event whose data
 * (a new deal) only the snapshot carries. 'clock' means nobody played: a player left or came back.
 */
export function applyDelta(d: GameDelta): 'applied' | 'ignored' | 'resync' | 'clock' {
  const snap = useGameStore.getState().snap
  if (!snap || d.duplicate) return 'ignored'
  if (d.v === snap.v && d.ev.length === 0) {
    useGameStore.setState({ snap: { ...snap, away: d.away }, endsAt: deadline(d.left) })
    return 'clock'
  }
  if (d.v <= snap.v) return 'ignored'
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
    endsAt: deadline(d.left),
    snap: {
      ...snap,
      v: d.v,
      board,
      myTiles,
      lastHand,
      turn: d.turn,
      away: d.away,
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

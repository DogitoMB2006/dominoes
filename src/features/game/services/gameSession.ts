import { toast } from '@/shared/ui/toast'
import { errorCode, errorMessage } from '@/shared/supabase/errors'
import { cosmeticsFrom, placementFor } from '@/features/cosmetics/registry'
import type { End, GameDelta, GameSnapshot, TileCode } from '../engine/types'
import { applyDelta, clearGame, setSnapshot, useGameStore } from '../stores/gameStore'
import { resetView, useViewStore } from '../stores/viewStore'
import { clearTimeline, playDelta } from '../animations/timeline'
import { sfx } from '../audio/sfx'
import { gameTransport } from './index'

/** Orchestrates one table: snapshot, ordered deltas, resync on gaps, local playback. */

let current: string | null = null
let syncing: Promise<void> | null = null

function adoptSnapshot(s: GameSnapshot) {
  const prev = useGameStore.getState().snap
  if (prev && s.v < prev.v) return
  setSnapshot(s)
  const newHand = !prev || prev.handNo !== s.handNo
  const forfeited = s.lastHand?.reason === 'forfeit'
  if (forfeited) clearTimeline()
  useViewStore.setState({
    displayTurn: s.turn,
    summaryVisible: s.status !== 'playing' && !!s.lastHand,
    ...(newHand || forfeited ? { boardMood: 'normal', endChoice: null, inFlight: null } : {}),
  })
  if (newHand && prev) sfx.play('deal')
}

function resync(gameId: string) {
  if (syncing) return syncing
  const request = gameTransport
    .snapshot(gameId)
    .then((s) => { if (current === gameId) adoptSnapshot(s) })
    .catch((err) => {
      if (current !== gameId) return
      const code = errorCode(err)
      if (code === 'not_a_player' || code === 'game_not_found') {
        if (!useGameStore.getState().snap) useGameStore.setState({ unavailable: true })
        return
      }
      toast(errorMessage(err), 'error')
    })
    .finally(() => { if (syncing === request) syncing = null })
  syncing = request
  return request
}

function handleDelta(gameId: string, d: GameDelta) {
  if (current !== gameId) return
  const snap = useGameStore.getState().snap
  if (!snap && !d.duplicate) {
    void resync(gameId).then(() => {
      const loaded = useGameStore.getState().snap
      if (loaded?.id === gameId && loaded.v < d.v) handleDelta(gameId, d)
    })
    return
  }
  const result = applyDelta(d)
  if (result === 'ignored') return
  if (result === 'resync') {
    // An in-flight snapshot may have started before this delta committed.
    if (syncing) void syncing.then(() => { if (current === gameId) void resync(gameId) })
    else void resync(gameId)
    return
  }
  if (d.ev.some((e) => e.k === 'hand_end' && e.reason === 'forfeit')) {
    clearTimeline()
    useViewStore.setState({ summaryVisible: true, displayTurn: null, endChoice: null, inFlight: null, boardMood: 'normal' })
    return
  }
  const play = d.ev.find((e) => e.k === 'play')
  const seatInfo = play && snap?.seats.find((s) => s.seat === play.seat)
  playDelta(d, placementFor(cosmeticsFrom(seatInfo?.equipped).placement).durationMs)
  if (play && play.seat === snap?.mySeat) useViewStore.setState({ inFlight: null })
}

export function startSession(gameId: string) {
  current = gameId
  void resync(gameId)
  const unsubscribe = gameTransport.subscribe(gameId, {
    onDelta: (d) => handleDelta(gameId, d),
    onSubscribed: () => void resync(gameId),
  })
  const onVisible = () => document.visibilityState === 'visible' && void resync(gameId)
  document.addEventListener('visibilitychange', onVisible)
  return () => {
    current = null
    syncing = null
    unsubscribe()
    document.removeEventListener('visibilitychange', onVisible)
    clearTimeline()
    clearGame()
    resetView()
  }
}

export async function forfeitMatch(gameId: string) {
  try {
    const left = await gameTransport.forfeit(gameId)
    if (!left && current === gameId) await resync(gameId)
    return left
  } catch (err) {
    toast(errorMessage(err), 'error')
    return false
  }
}

export async function leaveForfeitedMatch(gameId: string) {
  try {
    await gameTransport.leaveForfeitedMatch(gameId)
    return true
  } catch (err) {
    toast(errorMessage(err), 'error')
    return false
  }
}

export async function playTile(tile: TileCode, end: End) {
  const snap = useGameStore.getState().snap
  if (!snap) return
  useViewStore.setState({ inFlight: tile, endChoice: null })
  try {
    handleDelta(snap.id, await gameTransport.play(snap.id, tile, end, snap.v))
  } catch (err) {
    useViewStore.setState({ inFlight: null })
    if (errorCode(err) === 'stale_version') void resync(snap.id)
    else toast(errorMessage(err), 'error')
  }
}

export async function dealNextHand() {
  const snap = useGameStore.getState().snap
  if (!snap) return
  try {
    handleDelta(snap.id, await gameTransport.nextHand(snap.id, snap.v))
  } catch (err) {
    toast(errorMessage(err), 'error')
  }
}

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
/** last time the server told us anything; the watchdog resyncs when this goes stale */
let lastHeard = 0
// shortcut: polls a snapshot after 15 s of silence, fine for a few tables per client; upgrade to a server heartbeat if load grows.
const SILENCE_MS = 15_000
/** the player just opened or came back to the table: take the seat back from the server */
let returning = false

/** Seen on screen, so the lobby must not show it again. */
function resultSeen(gameId: string) {
  // hidden: keep it for when the player looks
  if (document.visibilityState === 'visible') void gameTransport.clearResult(gameId).catch(() => {})
}

function adoptSnapshot(s: GameSnapshot) {
  const prev = useGameStore.getState().snap
  lastHeard = Date.now()
  if (prev && s.v < prev.v) return
  setSnapshot(s)
  const newHand = !prev || prev.handNo !== s.handNo
  const forfeited = s.lastHand?.reason === 'forfeit'
  if (forfeited) clearTimeline()
  useViewStore.setState({
    displayTurn: s.turn,
    summaryVisible: s.status !== 'playing' && !!s.lastHand,
    // the snapshot already holds the outcome of any play we were waiting on
    inFlight: null,
    ...(newHand || forfeited ? { boardMood: 'normal', endChoice: null } : {}),
  })
  if (newHand && prev) sfx.play('deal')
  if (s.status === 'finished') resultSeen(s.id)
  else if (returning && s.mySeat !== null && s.away.includes(s.mySeat)) void takeControl()
  returning = false
}

function resync(gameId: string) {
  if (syncing) return syncing
  const request = gameTransport
    .snapshot(gameId)
    .then((s) => { if (current === gameId) adoptSnapshot(s) })
    .catch(async (err) => {
      if (current !== gameId) return
      const code = errorCode(err)
      if (code === 'not_a_player' || code === 'game_not_found') {
        // the room closed after the match ended: its result was kept
        const saved = await gameTransport.savedResult().catch(() => null)
        if (current !== gameId) return
        if (saved?.id === gameId) adoptSnapshot(saved)
        else if (useGameStore.getState().snap?.status !== 'finished') useGameStore.setState({ unavailable: true })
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
  lastHeard = Date.now()
  const snap = useGameStore.getState().snap
  // the server already moved past what we sent (someone else dealt, a retried play): catch up
  if (d.duplicate) {
    void resync(gameId)
    return
  }
  if (!snap) {
    void resync(gameId).then(() => {
      const loaded = useGameStore.getState().snap
      if (loaded?.id === gameId && loaded.v < d.v) handleDelta(gameId, d)
    })
    return
  }
  const result = applyDelta(d)
  if (result === 'ignored') return
  if (result === 'clock') {
    // my seat may have been taken away by the host, which only the server can tell
    if (snap.mySeat !== null && d.away.includes(snap.mySeat)) void resync(gameId)
    return
  }
  if (result === 'resync') {
    // An in-flight snapshot may have started before this delta committed.
    if (syncing) void syncing.then(() => { if (current === gameId) void resync(gameId) })
    else void resync(gameId)
    return
  }
  if (d.status === 'finished') resultSeen(gameId)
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

let warm: { snap: GameSnapshot; at: number } | null = null

/** Fetches the first snapshot while the room is still on screen, so the table opens already dealt. */
export async function warmSession(gameId: string) {
  // a failure is not reported here: startSession asks again and handles it
  warm = await gameTransport.snapshot(gameId).then((snap) => ({ snap, at: Date.now() }), () => null)
}

export function startSession(gameId: string) {
  current = gameId
  returning = true
  if (warm?.snap.id === gameId && Date.now() - warm.at < 5_000) adoptSnapshot(warm.snap)
  void resync(gameId)
  const unsubscribe = gameTransport.subscribe(gameId, {
    onDelta: (d) => handleDelta(gameId, d),
    onSubscribed: () => { returning = true; void resync(gameId) },
  })
  const onVisible = () => {
    if (document.visibilityState !== 'visible') return
    returning = true
    void resync(gameId)
  }
  document.addEventListener('visibilitychange', onVisible)
  // a dropped broadcast or a dead socket would otherwise freeze the table forever
  lastHeard = Date.now()
  const watchdog = setInterval(() => {
    const status = useGameStore.getState().snap?.status
    if (status === 'finished' || document.visibilityState !== 'visible') return
    if (Date.now() - lastHeard > SILENCE_MS) void resync(gameId)
  }, 5_000)
  let nudgedAt = 0
  const clock = setInterval(() => {
    const { endsAt, snap } = useGameStore.getState()
    if (endsAt === null || !snap || snap.status === 'finished') return
    // the server allows 1.5 s of grace after zero; a lost request is asked again
    if (Date.now() < endsAt + 1_600 || Date.now() < nudgedAt + 3_000) return
    nudgedAt = Date.now()
    void gameTransport.expireTurn(gameId).catch(() => {})
  }, 400)
  return () => {
    current = null
    syncing = null
    clearInterval(watchdog)
    clearInterval(clock)
    unsubscribe()
    document.removeEventListener('visibilitychange', onVisible)
    clearTimeline()
    clearGame()
    resetView()
  }
}

export async function refreshTable() {
  if (current) await resync(current)
}

/** Back in the seat the server was playing for. */
export async function takeControl() {
  const gameId = current
  if (!gameId) return
  try {
    handleDelta(gameId, await gameTransport.takeControl(gameId))
  } catch {
    // a lost seat or a dead connection: the snapshot tells which
    void resync(gameId)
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

export async function stopWatching(roomId: string) {
  try {
    await gameTransport.stopWatching(roomId)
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
    // a timeout may hide a play the server did commit: always check the real state
    void resync(snap.id)
    if (errorCode(err) !== 'stale_version') toast(errorMessage(err), 'error')
  }
}

export async function dealNextHand() {
  const snap = useGameStore.getState().snap
  if (!snap) return
  try {
    handleDelta(snap.id, await gameTransport.nextHand(snap.id, snap.v))
  } catch (err) {
    void resync(snap.id)
    toast(errorMessage(err), 'error')
  }
}
